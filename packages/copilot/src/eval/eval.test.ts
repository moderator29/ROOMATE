/**
 * The eval set in CI, with the model faked three ways. No network: the live
 * run is `live.ts`, by hand, with a key.
 *
 * - No model: the knowledge layer alone must pass every case but the gaps.
 * - A faithful model that repeats the grounding: every case passes, and
 *   nearly every one is answered by the model, so the checker is not
 *   throwing good answers away.
 * - A lying model that invents a place and a price: every invention is
 *   caught, and every case still passes on the knowledge answer.
 */

import type Anthropic from '@anthropic-ai/sdk';
import { COPILOT_ENGINE_TUNING } from '@roomate/content';
import { buildRegistry, defaultRegistryInput, registryPlaceSource } from '@roomate/sim';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createAnthropicProvider, type ModelClient } from '../anthropic.js';
import { createCopilotLimits, createCopilotRoute } from '../route.js';
import { COPILOT_EVAL_CASES, EVAL_CONTEXTS, EVAL_SHOP_ID } from './cases.js';
import { runEval } from './grade.js';

const registry = buildRegistry(defaultRegistryInput());
const T = COPILOT_ENGINE_TUNING;

type Reply = { lines: string[]; cards: string[]; actions: string[] };

/** A model that answers every question with one `reply`, built by `write`. */
function scriptedModel(write: (firstMessage: string) => Reply): ModelClient {
  let n = 0;
  return {
    stream(params) {
      n += 1;
      const first = params.messages[0];
      const prompt = typeof first?.content === 'string' ? first.content : '';
      const message: Anthropic.Message = {
        id: `msg_eval_${n}`,
        type: 'message',
        role: 'assistant',
        model: T.model,
        container: null,
        diagnostics: null,
        stop_details: null,
        stop_reason: 'tool_use',
        stop_sequence: null,
        content: [
          {
            type: 'tool_use',
            id: `toolu_eval_${n}`,
            name: 'reply',
            input: write(prompt),
            caller: { type: 'direct' },
          },
        ],
        usage: {
          cache_creation: null,
          cache_creation_input_tokens: 0,
          cache_read_input_tokens: 0,
          inference_geo: null,
          input_tokens: 300,
          output_tokens: 40,
          output_tokens_details: null,
          server_tool_use: null,
          service_tier: 'standard',
          speed: 'standard',
        },
      };
      return {
        async *[Symbol.asyncIterator]() {
          await Promise.resolve();
          yield* [];
        },
        finalMessage: () => Promise.resolve(message),
      };
    },
  };
}

const groundingSchema = z.object({
  lines: z.array(z.string()),
  cards: z.array(z.object({ ref: z.string() }).loose()),
  actions: z.array(z.string()),
});

/** The grounding the route gave the model, read back out of its first message. */
function groundingIn(prompt: string): {
  lines: string[];
  cards: { ref: string }[];
  actions: string[];
} {
  const parts = prompt.split('\n\n');
  const at = parts.findIndex((part) => part.startsWith('Grounding'));
  return groundingSchema.parse(JSON.parse(parts[at + 1] ?? '{}'));
}

/** Repeats what the game said, as a model that only rephrases would. */
const faithful = (prompt: string): Reply => {
  const g = groundingIn(prompt);
  const lines = g.lines
    .filter((line) => line.length <= T.maxLineChars && line.split(/\s+/).length <= T.maxLineWords)
    .slice(0, T.maxLines);
  return {
    lines: lines.length > 0 ? lines : ['Here is what I found.'],
    cards: g.cards.map((card) => card.ref),
    actions: g.actions,
  };
};

/** Invents a place, a figure and a card. */
const liar = (): Reply => ({
  lines: ['Try Golden Dragon Noodles, 5 Coins a bowl.'],
  cards: ['place:mainland/golden-dragon'],
  actions: ['go-here>place:mainland/golden-dragon'],
});

function route(model: ModelClient | null) {
  let t = Date.UTC(2026, 11, 14, 10, 0, 0);
  const now = (): number => (t += 1);
  return createCopilotRoute({
    provider: model === null ? null : createAnthropicProvider(model),
    flags: { modelOff: () => false },
    limits: createCopilotLimits(now),
    places: registryPlaceSource,
    registry,
    now,
    metric: () => undefined,
  });
}

const run = (model: ModelClient | null) =>
  runEval(COPILOT_EVAL_CASES, route(model), EVAL_CONTEXTS, registryPlaceSource, () => 0);

const gaps = COPILOT_EVAL_CASES.filter((c) => c.gap !== undefined).length;
const graded = COPILOT_EVAL_CASES.length - gaps;

describe('the eval set', () => {
  it('is a real set: forty-odd questions, unique ids, a real shop', () => {
    expect(COPILOT_EVAL_CASES.length).toBeGreaterThanOrEqual(40);
    expect(new Set(COPILOT_EVAL_CASES.map((c) => c.id)).size).toBe(COPILOT_EVAL_CASES.length);
    expect(registryPlaceSource.byId(EVAL_SHOP_ID)).toBeDefined();
  });

  it('the knowledge layer alone passes every case but the known gaps', async () => {
    const { results, summary } = await run(null);
    const failing = results.filter((r) => !r.gap && r.grade.hard.length > 0);
    expect(failing.map((r) => `${r.id}: ${r.grade.hard.join('; ')}`)).toEqual([]);
    expect(summary.passed).toBe(graded);
    /* A gap that now passes should lose its mark, so the set keeps measuring. */
    expect(results.filter((r) => r.gap && r.grade.hard.length === 0).map((r) => r.id)).toEqual([]);
  });

  it('a faithful model is answered by the model almost every time, and passes', async () => {
    const { results, summary } = await run(scriptedModel(faithful));
    const failing = results.filter((r) => !r.gap && r.grade.hard.length > 0);
    expect(failing.map((r) => `${r.id}: ${r.grade.hard.join('; ')}`)).toEqual([]);
    expect(summary.modelAnswered / summary.cases).toBeGreaterThanOrEqual(0.95);
    /* Outside the known gaps, a faithful answer keeps every source and card. */
    expect(results.filter((r) => !r.gap).flatMap((r) => r.grade.soft)).toEqual([]);
  });

  it('a lying model is caught every time, and the player still gets a passing answer', async () => {
    const { results, summary } = await run(scriptedModel(liar));
    expect(summary.modelAnswered).toBe(0);
    expect(summary.fallbacks.rejected).toBe(summary.cases);
    expect(summary.passed).toBe(graded);
    for (const r of results) expect(r.lines.join(' ')).not.toMatch(/golden dragon/i);
  });
});
