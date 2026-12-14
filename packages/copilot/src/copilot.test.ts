/**
 * Nosy's server engine, end to end, with the model faked. No test here
 * reaches the network: the Anthropic client is a script of messages.
 */

import type Anthropic from '@anthropic-ai/sdk';
import {
  COPILOT_ENGINE_TUNING,
  COPILOT_ENGINE_VOICE,
  COPILOT_TUNING,
  VENUES,
  brandForVenue,
  formatCoinsFull,
  venueStock,
} from '@roomate/content';
import { copilotEventSchema, type CopilotEvent, type CopilotRequestInput } from '@roomate/shared';
import {
  answerQuestion,
  buildRegistry,
  defaultRegistryInput,
  registryPlaceSource,
  type CopilotContext,
} from '@roomate/sim';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAnthropicProvider, type ModelClient } from './anthropic.js';
import { Grounding } from './grounding.js';
import {
  createCopilotLimits,
  createCopilotRoute,
  type CopilotMetric,
  type CopilotUsageEntry,
  type FlagSource,
  type RouteDeps,
} from './route.js';
import {
  anyFlagOff,
  supabaseFlagSource,
  supabasePlayerLimits,
  supabaseUsageRecorder,
} from './supabase.js';
import { memoryPlayerLimits } from './limits.js';
import { COPILOT_TOOL_NAMES, COPILOT_TOOLS, groundAnswer, runCopilotTool } from './tools.js';
import { checkReply } from './validate.js';

const T = COPILOT_ENGINE_TUNING;
const registry = buildRegistry(defaultRegistryInput());

/* ------------------------------------------------------------ fixtures */

const firstOpenFood = registry.records.find(
  (r) => r.source === 'place' && r.status === 'open' && r.filter === 'food',
);
if (firstOpenFood === undefined) throw new Error('the seed world has an open food place');
const FOOD = firstOpenFood;

const CONTEXT: CopilotContext = {
  clock: { day: 3, minuteOfDay: 600 },
  money: { balanceMinor: 12_000, rentPaidThroughDay: 0 },
};

const USAGE: Anthropic.Usage = {
  cache_creation: null,
  cache_creation_input_tokens: 0,
  cache_read_input_tokens: 0,
  inference_geo: null,
  input_tokens: 400,
  output_tokens: 60,
  output_tokens_details: null,
  server_tool_use: null,
  service_tier: 'standard',
  speed: 'standard',
};

let ids = 0;

function toolUse(name: string, input: unknown): Anthropic.ToolUseBlock {
  ids += 1;
  return { type: 'tool_use', id: `toolu_${ids}`, name, input, caller: { type: 'direct' } };
}

function text(value: string): Anthropic.TextBlock {
  return { type: 'text', text: value, citations: null };
}

function message(
  content: Anthropic.ContentBlock[],
  stop: Anthropic.StopReason = 'tool_use',
  usage: Partial<Anthropic.Usage> = {},
): Anthropic.Message {
  return {
    id: `msg_${(ids += 1)}`,
    type: 'message',
    role: 'assistant',
    model: T.model,
    container: null,
    diagnostics: null,
    stop_details: null,
    stop_reason: stop,
    stop_sequence: null,
    content,
    usage: { ...USAGE, ...usage },
  };
}

interface FakeModel {
  readonly client: ModelClient;
  /** Each turn's request, with a copy of its messages as they were sent. */
  readonly calls: { params: Anthropic.MessageStreamParams; messages: Anthropic.MessageParam[] }[];
}

/** A model that plays back these messages, one per turn. */
function fakeModel(turns: (Anthropic.Message | 'hang' | Error)[]): FakeModel {
  const calls: FakeModel['calls'] = [];
  const client: ModelClient = {
    stream(params, options) {
      calls.push({ params, messages: structuredClone(params.messages) });
      const next = turns.shift();
      if (next === undefined) throw new Error('the script ran out');
      if (next instanceof Error) throw next;
      if (next === 'hang') {
        const stopped = new Promise<Anthropic.Message>((_, reject) => {
          options.signal.addEventListener('abort', () => reject(new Error('aborted')));
        });
        return {
          [Symbol.asyncIterator]: () => ({
            next: () => stopped.then(() => ({ done: true as const, value: undefined })),
          }),
          finalMessage: () => stopped,
        };
      }
      return {
        async *[Symbol.asyncIterator]() {
          let index = 0;
          for (const block of next.content) {
            yield { type: 'content_block_start', index, content_block: block };
            index += 1;
          }
          await Promise.resolve();
        },
        finalMessage: () => Promise.resolve(next),
      };
    },
  };
  return { client, calls };
}

interface Harness {
  readonly route: (request: Request) => Promise<Response>;
  readonly metrics: CopilotMetric[];
  readonly usage: CopilotUsageEntry[];
  readonly clock: { now: number };
}

function harness(over: Partial<RouteDeps> & { model?: FakeModel | null } = {}): Harness {
  const clock = { now: Date.UTC(2026, 11, 14, 12, 0, 0) };
  const now = (): number => clock.now;
  const metrics: CopilotMetric[] = [];
  const usage: CopilotUsageEntry[] = [];
  const { model: given, ...deps } = over;
  const model = given === undefined ? fakeModel([]) : given;
  const route = createCopilotRoute({
    provider: model === null ? null : createAnthropicProvider(model.client),
    flags: { modelOff: () => false },
    limits: createCopilotLimits(now),
    places: registryPlaceSource,
    registry,
    now,
    metric: (m) => metrics.push(m),
    usage: {
      record: (entry) => {
        usage.push(entry);
        return Promise.resolve();
      },
    },
    ...deps,
  });
  return { route, metrics, usage, clock };
}

function body(over: Partial<CopilotRequestInput> = {}): CopilotRequestInput {
  return {
    question: 'Where can I eat?',
    context: {
      clock: { day: 3, minuteOfDay: 600 },
      money: { balanceMinor: 12_000, rentPaidThroughDay: 0 },
    },
    history: [],
    playerId: 'device_test_0001',
    smarter: true,
    ...over,
  };
}

function post(payload: unknown, headers: Record<string, string> = {}): Request {
  return new Request('https://roomate.test/api/copilot', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-real-ip': '203.0.113.7', ...headers },
    body: typeof payload === 'string' ? payload : JSON.stringify(payload),
  });
}

async function events(response: Response): Promise<CopilotEvent[]> {
  const raw = await response.text();
  return raw
    .split('\n\n')
    .filter((block) => block.trim() !== '')
    .map((block) => {
      const data = block.split('\n').find((line) => line.startsWith('data: '));
      return copilotEventSchema.parse(JSON.parse(data?.slice(6) ?? 'null'));
    });
}

async function answerOf(response: Response) {
  const all = await events(response);
  const answers = all.filter((e) => e.type === 'answer');
  expect(answers).toHaveLength(1);
  expect(all.at(-1)?.type).toBe('answer');
  const last = answers[0];
  if (last?.type !== 'answer') throw new Error('no answer');
  return { answer: last, all };
}

afterEach(() => {
  vi.useRealTimers();
});

const fail = (): Promise<Response> => Promise.reject(new Error('no route'));

/* ---------------------------------------------------------------- tests */

describe('no key, no switch, no model', () => {
  it('answers from the knowledge layer when no key is set', async () => {
    const h = harness({ model: null });
    const response = await h.route(post(body()));
    expect(response.headers.get('content-type')).toContain('text/event-stream');
    const { answer } = await answerOf(response);
    expect(answer.source).toBe('knowledge');
    expect(answer.fallback).toBe('no-key');
    const local = answerQuestion('Where can I eat?', CONTEXT, registryPlaceSource);
    expect(answer.answer.lines).toEqual(local.lines);
    expect(answer.notice).toBeUndefined();
  });

  it('never asks the model when "Smarter answers" is off', async () => {
    const model = fakeModel([]);
    const h = harness({ model });
    const { answer } = await answerOf(await h.route(post(body({ smarter: false }))));
    expect(answer.fallback).toBe('not-asked');
    expect(model.calls).toHaveLength(0);
  });

  it('the kill switch sends every question to the knowledge layer at once', async () => {
    const model = fakeModel([]);
    let off = false;
    const h = harness({ model, flags: { modelOff: () => off } });
    off = true;
    const { answer } = await answerOf(await h.route(post(body())));
    expect(answer.fallback).toBe('kill-switch');
    expect(model.calls).toHaveLength(0);
    const status = await h.route(new Request('https://roomate.test/api/copilot'));
    expect(await status.json()).toEqual({ model: 'off', reason: 'kill-switch', modelId: T.model });
  });

  it('the status never carries a secret', async () => {
    const h = harness();
    const status = await (await h.route(new Request('https://roomate.test/api/copilot'))).text();
    expect(JSON.parse(status)).toEqual({ model: 'on', reason: 'ready', modelId: T.model });
    expect(status).not.toMatch(/key|sk-|secret/i);
  });
});

describe('the model only rephrases and chooses', () => {
  it('looks a place up with a real tool, then answers with its refs', async () => {
    const ref = `place:${FOOD.id}`;
    const go = `go-here>place:${FOOD.id}`;
    const model = fakeModel([
      message([toolUse('find_place', { query: FOOD.name })]),
      message(
        [
          toolUse('reply', {
            lines: [`Try ${FOOD.name}.`, 'Bring an appetite.'],
            cards: [ref],
            actions: [go],
          }),
        ],
        'tool_use',
      ),
    ]);
    const h = harness({ model });
    const { answer, all } = await answerOf(await h.route(post(body())));
    expect(answer.source).toBe('model');
    expect(answer.answer.cards).toEqual([{ kind: 'place', placeId: FOOD.id, here: false }]);
    expect(answer.answer.proposals).toEqual([
      {
        action: 'go-here',
        target: { source: 'place', id: FOOD.id },
        consequential: true,
        confirm: 'required',
      },
    ]);
    expect(answer.answer.citations).toContainEqual({ source: 'place', id: FOOD.id });
    /* The stream said it was asking, then looking, then each checked line. */
    expect(all.map((e) => e.type)).toEqual(['status', 'status', 'line', 'line', 'answer']);
    /* The second turn carried the tool's real result back. */
    const second = model.calls[1]?.messages.at(-1);
    expect(JSON.stringify(second)).toContain(FOOD.name);
    expect(h.metrics[0]).toMatchObject({ source: 'model', inputTokens: 800, outputTokens: 120 });
  });

  it('sends the fast tier, a capped output and only Nosy’s tools', async () => {
    const model = fakeModel([
      message([toolUse('reply', { lines: ['Here is how.'], cards: [], actions: [] })]),
    ]);
    await answerOf(await harness({ model }).route(post(body({ question: 'How do I move?' }))));
    const params = model.calls[0]?.params;
    expect(params?.model).toBe(T.model);
    expect(params?.max_tokens).toBe(T.maxOutputTokens);
    expect(params?.tools?.map((tool) => ('name' in tool ? tool.name : ''))).toEqual([
      ...COPILOT_TOOL_NAMES,
    ]);
  });

  it('never runs a tool that is not Nosy’s, and says so to the model', async () => {
    const model = fakeModel([
      message([toolUse('buy_item', { item: 'sofa' })]),
      message([toolUse('reply', { lines: ['I cannot buy for you.'], cards: [], actions: [] })]),
    ]);
    const h = harness({ model });
    const { answer } = await answerOf(await h.route(post(body({ question: 'buy me a sofa' }))));
    expect(answer.source).toBe('model');
    expect(answer.answer.proposals).toEqual([]);
    const result = model.calls[1]?.messages.at(-1);
    expect(JSON.stringify(result)).toContain('"is_error":true');
    expect(JSON.stringify(result)).toContain('no such tool');
    expect(h.metrics[0]?.refusedTools).toBe(1);
    expect(h.usage[0]?.refusedTools).toBe(1);
  });

  it('has no tool that pays, buys, sends, books or travels', () => {
    for (const tool of COPILOT_TOOLS) {
      expect('name' in tool ? tool.name : '').not.toMatch(
        /pay|buy|send|book|travel|spend|transfer/,
      );
    }
  });

  it('drops an invented card and answers from the knowledge layer', async () => {
    const model = fakeModel([
      message([
        toolUse('reply', {
          lines: ['Try the noodle bar.'],
          cards: ['place:mainland/made-up-noodles'],
          actions: [],
        }),
      ]),
    ]);
    const { answer } = await answerOf(await harness({ model }).route(post(body())));
    expect(answer.source).toBe('knowledge');
    expect(answer.fallback).toBe('rejected');
    expect(JSON.stringify(answer.answer)).not.toContain('made-up-noodles');
  });

  it('drops an invented action, even on a real place', async () => {
    const model = fakeModel([
      message([
        toolUse('reply', {
          lines: ['Off you go.'],
          cards: [],
          actions: [`go-here>place:${FOOD.id}`],
        }),
      ]),
    ]);
    const { answer } = await answerOf(
      await harness({ model }).route(post(body({ question: 'How do I move?' }))),
    );
    expect(answer.source).toBe('knowledge');
    expect(answer.fallback).toBe('rejected');
  });

  it('drops a line naming a place the game never gave', async () => {
    const model = fakeModel([
      message([
        toolUse('reply', { lines: ['Go to Golden Dragon Noodles.'], cards: [], actions: [] }),
      ]),
    ]);
    const { answer } = await answerOf(await harness({ model }).route(post(body())));
    expect(answer.fallback).toBe('rejected');
  });

  it('drops a line with a figure the game never said', async () => {
    const model = fakeModel([
      message([toolUse('reply', { lines: ['Rent is 99999 Coins.'], cards: [], actions: [] })]),
    ]);
    const { answer } = await answerOf(
      await harness({ model }).route(post(body({ question: 'how do i make rent' }))),
    );
    expect(answer.fallback).toBe('rejected');
  });

  it('falls back on a refusal, a cut turn, or too many turns', async () => {
    for (const script of [
      [message([text('No.')], 'refusal')],
      [message([toolUse('find_place', { query: 'fo' })], 'max_tokens')],
      Array.from({ length: T.maxModelTurns }, () => message([toolUse('rent_status', {})])),
    ]) {
      const { answer } = await answerOf(
        await harness({ model: fakeModel(script) }).route(post(body())),
      );
      expect(answer.source).toBe('knowledge');
      expect(['refused', 'rejected']).toContain(answer.fallback);
    }
  });

  it('a provider error is silent to the player and logs no message', async () => {
    const failure = Object.assign(new Error('upstream said: sk-ant-should-never-print'), {
      status: 529,
    });
    const h = harness({ model: fakeModel([failure]) });
    const { answer } = await answerOf(await h.route(post(body())));
    expect(answer.fallback).toBe('provider-error');
    expect(answer.notice).toBeUndefined();
    expect(h.metrics[0]?.errorStatus).toBe(529);
    expect(JSON.stringify(h.metrics)).not.toContain('sk-ant');
    expect(JSON.stringify(h.metrics)).not.toContain('eat');
  });

  it('gives up at the timeout with the short version', async () => {
    vi.useFakeTimers();
    const h = harness({ model: fakeModel(['hang']) });
    const pending = h.route(post(body()));
    const response = await pending;
    const reading = answerOf(response);
    await vi.advanceTimersByTimeAsync(T.timeoutSeconds * 1000 + 10);
    const { answer } = await reading;
    expect(answer.fallback).toBe('timeout');
    expect(answer.notice).toBe(COPILOT_ENGINE_VOICE.slow);
  });
});

describe('limits and caps', () => {
  it('a player past their minute gets local answers with a friendly line', async () => {
    const turns = Array.from({ length: T.playerPerMinute }, () =>
      message([toolUse('reply', { lines: ['Here is how.'], cards: [], actions: [] })]),
    );
    const h = harness({ model: fakeModel(turns) });
    for (let i = 0; i < T.playerPerMinute; i += 1) {
      const { answer } = await answerOf(await h.route(post(body({ question: 'How do I move?' }))));
      expect(answer.source).toBe('model');
    }
    const { answer } = await answerOf(await h.route(post(body({ question: 'How do I move?' }))));
    expect(answer.fallback).toBe('rate-limited');
    expect(answer.notice).toBe(COPILOT_ENGINE_VOICE.rateLimited);
  });

  it('an address past its limit is refused with 429 and a wait', async () => {
    const h = harness({ model: null });
    for (let i = 0; i < T.ipPerMinute; i += 1) {
      expect((await h.route(post(body({ smarter: false })))).status).toBe(200);
    }
    const refused = await h.route(post(body({ smarter: false })));
    expect(refused.status).toBe(429);
    expect(Number(refused.headers.get('retry-after'))).toBeGreaterThan(0);
    expect(await refused.json()).toMatchObject({
      error: 'rate-limited',
      message: COPILOT_ENGINE_VOICE.rateLimited,
    });
  });

  it('a player past the day’s token budget gets local answers', async () => {
    const heavy = message(
      [toolUse('reply', { lines: ['Here is how.'], cards: [], actions: [] })],
      'tool_use',
      { input_tokens: T.playerTokensPerDay },
    );
    const model = fakeModel([heavy]);
    const h = harness({ model });
    expect(
      (await answerOf(await h.route(post(body({ question: 'How do I move?' }))))).answer.source,
    ).toBe('model');
    const { answer } = await answerOf(await h.route(post(body({ question: 'How do I move?' }))));
    expect(answer.fallback).toBe('budget');
    expect(model.calls).toHaveLength(1);
  });

  it('records counts for the admin panel, never text', async () => {
    const h = harness({ model: null });
    await answerOf(await h.route(post(body({ smarter: true }))));
    expect(h.usage).toEqual([
      {
        playerId: 'device_test_0001',
        model: false,
        fallback: true,
        inputTokens: 0,
        outputTokens: 0,
        refusedTools: 0,
      },
    ]);
  });
});

describe('input is checked before a word is read', () => {
  it('refuses a context key the switches do not allow', async () => {
    const payload = { ...body(), context: { ...body().context, otherPlayers: ['someone'] } };
    expect((await harness().route(post(payload))).status).toBe(400);
  });

  it('refuses an unknown field, a long question, bad JSON and a missing player', async () => {
    const h = harness();
    expect((await h.route(post({ ...body(), email: 'a@b.c' }))).status).toBe(400);
    expect((await h.route(post(body({ question: 'x'.repeat(281) })))).status).toBe(400);
    expect((await h.route(post('{not json'))).status).toBe(400);
    const { playerId: _drop, ...noPlayer } = body();
    expect((await h.route(post(noPlayer))).status).toBe(400);
    expect((await h.route(post(body({ question: '   ' })))).status).toBe(400);
  });

  it('refuses a body over the size limit, another site, and other methods', async () => {
    const h = harness();
    const big = post({ ...body(), pad: 'x'.repeat(T.maxBodyBytes) });
    expect((await h.route(big)).status).toBe(413);
    expect((await h.route(post(body(), { origin: 'https://elsewhere.test' }))).status).toBe(403);
    expect((await h.route(post(body(), { origin: 'https://roomate.test' }))).status).toBe(200);
    const put = new Request('https://roomate.test/api/copilot', { method: 'PUT', body: '{}' });
    expect((await h.route(put)).status).toBe(405);
  });
});

describe('the checker', () => {
  const knowledge = answerQuestion('Where can I eat?', CONTEXT, registryPlaceSource);
  const grounding = new Grounding();
  groundAnswer(knowledge, { context: CONTEXT, places: registryPlaceSource, registry, grounding });

  it('keeps a consequential action’s confirm from the grounding, whatever the model says', () => {
    const go = knowledge.proposals.find((p) => p.action === 'go-here');
    if (go === undefined) throw new Error('an open food place offers a journey');
    const checked = checkReply(
      {
        lines: ['Off you pop.'],
        cards: [],
        actions: [`go-here>${go.target.source}:${go.target.id}`],
      },
      grounding,
      knowledge,
    );
    expect(checked.ok && checked.answer.proposals[0]).toEqual({ ...go, confirm: 'required' });
  });

  it('fits everything the knowledge layer can offer in one reply', () => {
    expect(T.maxReplyCards).toBeGreaterThanOrEqual(
      COPILOT_TUNING.maxPlaceCards + COPILOT_TUNING.maxJobCards,
    );
    expect(T.maxReplyActions).toBeGreaterThanOrEqual(COPILOT_TUNING.maxPlaceCards * 2);
  });

  it('refuses markup, links, emoji and long lines', () => {
    for (const line of [
      '**Bold** move.',
      'See https://x.test',
      'Yum \u{1F35C}',
      'word '.repeat(13).trim(),
    ]) {
      expect(checkReply({ lines: [line], cards: [], actions: [] }, grounding, knowledge).ok).toBe(
        false,
      );
    }
  });

  it('allows names and figures the game said', () => {
    const first = knowledge.cards.find((c) => c.kind === 'place');
    const place = first?.kind === 'place' ? registryPlaceSource.byId(first.placeId) : undefined;
    if (place === undefined) throw new Error('a place card');
    const checked = checkReply(
      { lines: [`Try ${place.name}, it is open.`], cards: [], actions: [] },
      grounding,
      knowledge,
    );
    expect(checked.ok).toBe(true);
  });

  it('find_place carries the brand bible, and never a price the till might not charge', () => {
    const branded = VENUES.map((v) => ({ venue: v, brand: brandForVenue(v.id) })).find(
      ({ venue, brand }) => brand !== undefined && registry.byId.has(venue.place),
    );
    if (branded?.brand === undefined) throw new Error('a branded venue');
    const record = registry.byId.get(branded.venue.place);
    if (record === undefined) throw new Error('its registry record');
    const world = {
      context: CONTEXT,
      places: registryPlaceSource,
      registry,
      grounding: new Grounding(),
    };
    const outcome = runCopilotTool('find_place', { query: record.name }, world);
    expect(outcome.content).toContain(branded.brand.name);
    expect(outcome.content).toContain(branded.brand.tagline);
    const item = venueStock(branded.venue)[0];
    if (item === undefined) throw new Error('an item on its shelves');
    expect(outcome.content).toContain(item.name);
    /* A base shelf price is not quoted, so the model cannot say it either. */
    const quoted = checkReply(
      { lines: [`${item.name} is ${formatCoinsFull(item.price)} Coins.`], cards: [], actions: [] },
      world.grounding,
      knowledge,
    );
    expect(quoted.ok).toBe(false);
    const named = checkReply(
      { lines: [`They stock ${item.name}.`], cards: [], actions: [] },
      world.grounding,
      knowledge,
    );
    expect(named.ok).toBe(true);
  });

  it('a tool refuses input outside its schema', () => {
    const world = {
      context: CONTEXT,
      places: registryPlaceSource,
      registry,
      grounding: new Grounding(),
    };
    expect(runCopilotTool('find_place', { query: 'x', spend: 100 }, world).ok).toBe(false);
    expect(runCopilotTool('controls_help', { control: 'fly' }, world).ok).toBe(false);
    expect(runCopilotTool('jobs_available', { place_ref: 'place:nowhere/at-all' }, world).ok).toBe(
      false,
    );
  });
});

describe('the admin panel’s controls', () => {
  const target = (fetch: (input: string, init: RequestInit) => Promise<Response>) => ({
    url: 'https://db.test',
    anonKey: 'anon-public',
    fetch,
  });

  it('reads the switch, caches it, and treats an unreachable database as off', async () => {
    let now = 0;
    const fetch = vi.fn<(input: string, init: RequestInit) => Promise<Response>>(() =>
      Promise.resolve(new Response('true', { status: 200 })),
    );
    const flags: FlagSource = supabaseFlagSource(target(fetch), () => now);
    expect(await flags.modelOff()).toBe(false);
    expect(await flags.modelOff()).toBe(false);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch.mock.calls[0]?.[0]).toBe('https://db.test/rest/v1/rpc/copilot_model_enabled');
    now += 60_000;
    fetch.mockImplementationOnce(() => Promise.reject(new Error('down')));
    expect(await flags.modelOff()).toBe(true);
    expect(await anyFlagOff([{ modelOff: () => false }, { modelOff: () => true }]).modelOff()).toBe(
      true,
    );
  });

  it('takes a model question from the shared row, every copy alike', async () => {
    const fetch = vi.fn<(input: string, init: RequestInit) => Promise<Response>>(() =>
      Promise.resolve(Response.json({ verdict: 'rate-limited', retryAfter: 20 })),
    );
    const never = memoryPlayerLimits(
      { perMinute: 1, perDay: 1, tokensPerPlayer: 1, tokensForAll: 1 },
      () => 0,
    );
    const shared = supabasePlayerLimits(target(fetch), 'server-secret', never);
    expect(await shared.take('device_test_0001')).toBe('rate-limited');
    expect(fetch.mock.calls[0]?.[0]).toBe('https://db.test/rest/v1/rpc/copilot_take_question');
    const sentBody = fetch.mock.calls[0]?.[1].body;
    const sent: unknown = JSON.parse(typeof sentBody === 'string' ? sentBody : 'null');
    expect(sent).toMatchObject({
      p_secret: 'server-secret',
      p_player: 'device_test_0001',
      p_per_minute: T.playerPerMinute,
      p_per_day: T.playerPerDay,
      p_tokens_per_day: T.playerTokensPerDay,
      p_all_tokens_per_day: T.allTokensPerDay,
    });

    /* Two route copies share the one allowance: the second is refused by the row. */
    const row = { taken: 0 };
    const db = vi.fn<(input: string, init: RequestInit) => Promise<Response>>(() => {
      row.taken += 1;
      return Promise.resolve(Response.json({ verdict: row.taken <= 1 ? 'ok' : 'rate-limited' }));
    });
    const copies = [0, 1].map(() =>
      harness({
        model: fakeModel([
          message([toolUse('reply', { lines: ['Here is how.'], cards: [], actions: [] })]),
        ]),
        limits: createCopilotLimits(Date.now, supabasePlayerLimits(target(db), 's', never)),
      }),
    );
    const first = await answerOf(
      await (copies[0]?.route ?? fail)(post(body({ question: 'How do I move?' }))),
    );
    const second = await answerOf(
      await (copies[1]?.route ?? fail)(post(body({ question: 'How do I move?' }))),
    );
    expect(first.answer.source).toBe('model');
    expect(second.answer.fallback).toBe('rate-limited');
  });

  it('an unreachable database counts in memory, so the limits never lift', async () => {
    const down = vi.fn<(input: string, init: RequestInit) => Promise<Response>>(() =>
      Promise.reject(new Error('down')),
    );
    const memory = memoryPlayerLimits(
      { perMinute: 1, perDay: 5, tokensPerPlayer: 1000, tokensForAll: 1000 },
      () => 0,
    );
    const shared = supabasePlayerLimits(target(down), 's', memory);
    expect(await shared.take('device_test_0001')).toBe('ok');
    expect(await shared.take('device_test_0001')).toBe('rate-limited');
  });

  it('writes usage with the server secret and swallows a failure', async () => {
    const fetch = vi.fn<(input: string, init: RequestInit) => Promise<Response>>(() =>
      Promise.reject(new Error('down')),
    );
    const recorder = supabaseUsageRecorder(target(fetch), 'server-secret');
    await recorder.record({
      playerId: 'device_test_0001',
      model: true,
      fallback: false,
      inputTokens: 5,
      outputTokens: 2,
      refusedTools: 0,
    });
    const sentBody = fetch.mock.calls[0]?.[1].body;
    const raw = typeof sentBody === 'string' ? sentBody : '';
    const sent: unknown = JSON.parse(raw);
    expect(sent).toMatchObject({
      p_secret: 'server-secret',
      p_player: 'device_test_0001',
      p_model: true,
    });
    expect(raw).not.toContain('question');
  });
});
