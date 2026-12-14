/**
 * The admin panel's live counters: read-only, staff only, counts only.
 */

import type Anthropic from '@anthropic-ai/sdk';
import { COPILOT_ENGINE_TUNING, COPILOT_ENGINE_VOICE } from '@roomate/content';
import { copilotLiveCountersSchema, type CopilotRequestInput } from '@roomate/shared';
import { buildRegistry, defaultRegistryInput, registryPlaceSource } from '@roomate/sim';
import { describe, expect, it, vi } from 'vitest';
import { createAnthropicProvider, type ModelClient } from './anthropic.js';
import {
  createCopilotLimits,
  createCopilotRoute,
  type StaffCheck,
  type StaffVerdict,
} from './route.js';
import { supabaseStaffCheck } from './supabase.js';

const T = COPILOT_ENGINE_TUNING;
const registry = buildRegistry(defaultRegistryInput());
const SECRET_QUESTION = 'where can i eat a very particular sandwich';

function replyModel(): ModelClient {
  let n = 0;
  return {
    stream() {
      n += 1;
      const message: Anthropic.Message = {
        id: `msg_c_${n}`,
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
            id: `toolu_c_${n}`,
            name: 'reply',
            input: { lines: ['Here is how.'], cards: [], actions: [] },
            caller: { type: 'direct' },
          },
        ],
        usage: {
          cache_creation: null,
          cache_creation_input_tokens: 0,
          cache_read_input_tokens: 0,
          inference_geo: null,
          input_tokens: 300,
          output_tokens: 20,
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

function staff(verdict: StaffVerdict): StaffCheck & { tokens: (string | null)[] } {
  const tokens: (string | null)[] = [];
  return {
    tokens,
    canReadCopilot: (token) => {
      tokens.push(token);
      return Promise.resolve(verdict);
    },
  };
}

function build(check?: StaffCheck) {
  let t = Date.UTC(2026, 11, 14, 12, 0, 0);
  const now = (): number => (t += 5);
  return createCopilotRoute({
    provider: createAnthropicProvider(replyModel()),
    flags: { modelOff: () => false },
    limits: createCopilotLimits(now),
    places: registryPlaceSource,
    registry,
    now,
    metric: () => undefined,
    ...(check === undefined ? {} : { staff: check }),
  });
}

const ask = (question: string, smarter = true): Request => {
  const body: CopilotRequestInput = {
    question,
    context: { clock: { day: 3, minuteOfDay: 600 } },
    history: [],
    playerId: 'device_count_01',
    smarter,
  };
  return new Request('https://roomate.test/api/copilot', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-real-ip': '203.0.113.9' },
    body: JSON.stringify(body),
  });
};

const counters = (token?: string): Request =>
  new Request('https://roomate.test/api/copilot?view=counters', {
    headers: {
      'x-real-ip': '203.0.113.10',
      ...(token === undefined ? {} : { authorization: `Bearer ${token}` }),
    },
  });

const TOKEN = 'eyJhbGciOiJIUzI1NiJ9.staff-session.signature';

describe('live counters', () => {
  it('answer 503 when the admin database is not set up', async () => {
    const response = await build().route(counters(TOKEN));
    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({
      error: 'not-configured',
      message: COPILOT_ENGINE_VOICE.adminNotSetUp,
    });
  });

  it('refuse a caller with no session, and one whose role may not read them', async () => {
    const none = await build(staff('unauthorized')).route(counters());
    expect(none.status).toBe(401);
    expect(none.headers.get('www-authenticate')).toBe('Bearer');
    const moderator = await build(staff('forbidden')).route(counters(TOKEN));
    expect(moderator.status).toBe(403);
    expect(await moderator.json()).toMatchObject({ error: 'forbidden' });
  });

  it('show an administrator counts only, and reading them changes nothing', async () => {
    const check = staff('allowed');
    const route = build(check);
    await (await route(ask(SECRET_QUESTION))).text();
    await (await route(ask('how do i move', false))).text();

    const first = await route(counters(TOKEN));
    expect(first.status).toBe(200);
    expect(first.headers.get('cache-control')).toContain('no-store');
    const raw = await first.text();
    const body = copilotLiveCountersSchema.parse(JSON.parse(raw));
    expect(check.tokens).toEqual([TOKEN]);
    expect(body.scope).toBe('instance');
    expect(body.totals).toMatchObject({
      questions: 2,
      modelAnswered: 1,
      inputTokens: 300,
      outputTokens: 20,
    });
    expect(body.totals.fallbacks).toEqual({ 'not-asked': 1 });
    expect(body.players).toEqual([
      { playerKey: 'device_count_01', thisMinute: 1, today: 1, tokensToday: 320 },
    ]);
    expect(body.limits.playerPerMinute).toBe(T.playerPerMinute);
    expect(body.latencyMs.samples).toBe(2);
    expect(raw).not.toContain('sandwich');

    const again = copilotLiveCountersSchema.parse(await (await route(counters(TOKEN))).json());
    expect(again.totals).toEqual(body.totals);
  });

  it('are GET only: a POST with the view is an ordinary question, never a write', async () => {
    const route = build(staff('allowed'));
    const response = await route(
      new Request('https://roomate.test/api/copilot?view=counters', { method: 'DELETE' }),
    );
    expect(response.status).toBe(405);
  });
});

describe('supabaseStaffCheck', () => {
  const target = (fetch: (input: string, init: RequestInit) => Promise<Response>) => ({
    url: 'https://db.test',
    anonKey: 'anon-public',
    fetch,
  });

  it('asks the database as the caller, and only true lets them in', async () => {
    const fetch = vi.fn<(input: string, init: RequestInit) => Promise<Response>>(() =>
      Promise.resolve(Response.json(true)),
    );
    expect(await supabaseStaffCheck(target(fetch)).canReadCopilot(TOKEN)).toBe('allowed');
    expect(fetch.mock.calls[0]?.[0]).toBe('https://db.test/rest/v1/rpc/staff_can');
    const init = fetch.mock.calls[0]?.[1];
    expect(new Headers(init?.headers).get('authorization')).toBe(`Bearer ${TOKEN}`);
    expect(new Headers(init?.headers).get('apikey')).toBe('anon-public');
    expect(init?.body).toBe(JSON.stringify({ p_permission: 'copilot.read' }));
  });

  it('refuses on false, a 401, an error or no token at all', async () => {
    const answers: [Response | Error, StaffVerdict][] = [
      [Response.json(false), 'forbidden'],
      [new Response('{}', { status: 401 }), 'unauthorized'],
      [new Response('{}', { status: 403 }), 'forbidden'],
      [new Error('down'), 'forbidden'],
    ];
    for (const [answer, verdict] of answers) {
      const fetch = vi.fn<(input: string, init: RequestInit) => Promise<Response>>(() =>
        answer instanceof Error ? Promise.reject(answer) : Promise.resolve(answer),
      );
      expect(await supabaseStaffCheck(target(fetch)).canReadCopilot(TOKEN)).toBe(verdict);
    }
    const never = vi.fn<(input: string, init: RequestInit) => Promise<Response>>();
    expect(await supabaseStaffCheck(target(never)).canReadCopilot(null)).toBe('unauthorized');
    expect(never).not.toHaveBeenCalled();
  });
});
