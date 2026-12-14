/**
 * `POST /api/copilot`: one question in, a stream of server-sent events out
 * (`docs/design/COPILOT.md` §7 and §9). `GET` answers the status the admin
 * panel reads.
 *
 * In order, before a word is read: method, origin, body size, the address's
 * rate limit, then the zod schema. The knowledge layer answers first, always.
 * The model is asked only when the player switched "Smarter answers" on, a
 * key is set, the kill switch is off, and the player's limits and the day's
 * token budget allow it. Anything else, and any failure, sends the knowledge
 * answer. The stream always ends with exactly one `answer` event.
 *
 * Nothing here performs an action. An answer may carry proposals; a
 * consequential one carries `confirm: 'required'`, and only the client's
 * confirm card and the game's own intent can act on it.
 */

import { COPILOT_ENGINE_TUNING, COPILOT_ENGINE_VOICE } from '@roomate/content';
import {
  copilotRequestSchema,
  type CopilotAnswerWire,
  type CopilotContextWire,
  type CopilotEvent,
  type CopilotFallbackReason,
  type CopilotLiveCounters,
  type CopilotRefusal,
  type CopilotStatus,
} from '@roomate/shared';
import {
  answerQuestion,
  type CopilotAnswer,
  type CopilotContext,
  type PlaceSource,
  type Registry,
} from '@roomate/sim';
import { InstanceCounters } from './counters.js';
import { RateLimit, memoryPlayerLimits, type Clock, type PlayerLimits } from './limits.js';
import type { CopilotProvider, ProviderReply, ProviderRequest } from './provider.js';

const T = COPILOT_ENGINE_TUNING;

export interface CopilotLimits {
  /** Every request, by address. */
  readonly ip: RateLimit;
  /** Model questions, by player. */
  readonly player: PlayerLimits;
}

/** This instance's limits; `player` replaces the in-memory allowance with a shared one. */
export function createCopilotLimits(now: Clock, player?: PlayerLimits): CopilotLimits {
  return {
    ip: new RateLimit(T.ipPerMinute, T.ipPerDay, now),
    player:
      player ??
      memoryPlayerLimits(
        {
          perMinute: T.playerPerMinute,
          perDay: T.playerPerDay,
          tokensPerPlayer: T.playerTokensPerDay,
          tokensForAll: T.allTokensPerDay,
        },
        now,
      ),
  };
}

/** The kill switch. Read on every request, so turning it on takes effect at once. */
export interface FlagSource {
  modelOff(): boolean | Promise<boolean>;
}

/** One line per question for cost monitoring. Never the question, the answer or a key. */
export interface CopilotMetric {
  readonly source: 'model' | 'knowledge';
  readonly fallback: CopilotFallbackReason | null;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly ms: number;
  readonly questionChars: number;
  readonly refusedTools: number;
  /** For a provider error: the HTTP status when there was one, never the message. */
  readonly errorStatus: number | null;
}

/** One question's counts for the admin panel's usage view. Never its text. */
export interface CopilotUsageEntry {
  readonly playerId: string;
  /** The model answered. */
  readonly model: boolean;
  /** The player asked for the model, and the knowledge layer answered instead. */
  readonly fallback: boolean;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly refusedTools: number;
}

export interface UsageRecorder {
  record(entry: CopilotUsageEntry): Promise<void>;
}

export interface RouteDeps {
  /** Null when no key is set: every answer is the knowledge layer's. */
  readonly provider: CopilotProvider | null;
  readonly flags: FlagSource;
  readonly limits: CopilotLimits;
  readonly places: PlaceSource;
  readonly registry: Registry;
  readonly now: Clock;
  readonly metric: (metric: CopilotMetric) => void;
  /** Where usage goes for the admin panel. Absent: not recorded. */
  readonly usage?: UsageRecorder;
  /**
   * Who may read the live counters, decided by the database from the
   * caller's own staff session. Absent: the counters answer 503.
   */
  readonly staff?: StaffCheck;
  /** Whether player allowances are counted in the shared database row. */
  readonly sharedLimits?: boolean;
}

/** The answer of a staff check: signed in and allowed, signed in and not, or not signed in. */
export type StaffVerdict = 'allowed' | 'forbidden' | 'unauthorized';

export interface StaffCheck {
  /** `token` is the caller's own session token from `Authorization: Bearer`, or null. */
  canReadCopilot(token: string | null): Promise<StaffVerdict>;
}

/** The bearer token on a request, or null. */
function bearerOf(request: Request): string | null {
  const header = request.headers.get('authorization');
  const match =
    header === null ? null : /^Bearer\s+([A-Za-z0-9._~+/=-]{16,4096})$/.exec(header.trim());
  return match?.[1] ?? null;
}

const JSON_HEADERS = {
  'content-type': 'application/json; charset=utf-8',
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
};

function refuse(
  status: number,
  body: CopilotRefusal,
  headers: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...headers } });
}

/** The caller's address, as the platform's proxy reports it. */
function addressOf(request: Request): string {
  const real = request.headers.get('x-real-ip');
  if (real !== null && real.trim() !== '') return real.trim();
  const forwarded = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded === undefined || forwarded === '' ? 'unknown' : forwarded;
}

/** A browser on another site may not ask. A request with no Origin (a tool, a test) may. */
function sameOrigin(request: Request): boolean {
  const origin = request.headers.get('origin');
  if (origin === null) return true;
  try {
    return new URL(origin).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

/** The body as text, or null when it is larger than allowed. */
async function readCapped(request: Request, max: number): Promise<string | null> {
  const declared = Number(request.headers.get('content-length') ?? '0');
  if (Number.isFinite(declared) && declared > max) return null;
  if (request.body === null) return '';
  const reader: ReadableStreamDefaultReader<Uint8Array> = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) {
    all.set(chunk, at);
    at += chunk.byteLength;
  }
  return new TextDecoder().decode(all);
}

function toContext(wire: CopilotContextWire): CopilotContext {
  return {
    clock: { day: wire.clock.day, minuteOfDay: wire.clock.minuteOfDay },
    ...(wire.placeId === undefined ? {} : { placeId: wire.placeId }),
    ...(wire.money === undefined ? {} : { money: wire.money }),
    ...(wire.work === undefined ? {} : { work: wire.work }),
  };
}

function statusOf(error: unknown): number | null {
  return error instanceof Error && 'status' in error && typeof error.status === 'number'
    ? error.status
    : null;
}

/** The answer as it travels: the same records, in plain arrays. */
function toWire(answer: CopilotAnswer): CopilotAnswerWire {
  return {
    kind: answer.kind,
    topic: answer.topic,
    lines: [...answer.lines],
    cards: answer.cards.map((card) => ({ ...card })),
    citations: answer.citations.map((c) => ({ source: c.source, id: c.id })),
    proposals: answer.proposals.map((p) => ({ ...p, target: { ...p.target } })),
  };
}

function sse(event: CopilotEvent): string {
  return `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`;
}

const NOTICE: Partial<Record<CopilotFallbackReason, string>> = {
  'rate-limited': COPILOT_ENGINE_VOICE.rateLimited,
  timeout: COPILOT_ENGINE_VOICE.slow,
};

export function createCopilotRoute(deps: RouteDeps): (request: Request) => Promise<Response> {
  const counters = new InstanceCounters(deps.now());

  async function statusBody(): Promise<CopilotStatus> {
    const off = await deps.flags.modelOff();
    return deps.provider === null
      ? { model: 'off', reason: 'no-key', modelId: T.model }
      : off
        ? { model: 'off', reason: 'kill-switch', modelId: T.model }
        : { model: 'on', reason: 'ready', modelId: T.model };
  }

  async function status(): Promise<Response> {
    return new Response(JSON.stringify(await statusBody()), { status: 200, headers: JSON_HEADERS });
  }

  /**
   * The live counters: read-only, staff only. The role is checked by the
   * database from the caller's own session (`staff_can('copilot.read')`),
   * never by anything the browser says about itself.
   */
  async function liveCounters(request: Request): Promise<Response> {
    const address = deps.limits.ip.take(addressOf(request));
    if (!address.ok) {
      counters.addressRefusals += 1;
      return refuse(
        429,
        {
          error: 'rate-limited',
          message: COPILOT_ENGINE_VOICE.rateLimited,
          retryAfter: address.retryAfter,
        },
        { 'retry-after': String(address.retryAfter) },
      );
    }
    if (deps.staff === undefined) {
      return refuse(503, { error: 'not-configured', message: COPILOT_ENGINE_VOICE.adminNotSetUp });
    }
    const verdict = await deps.staff.canReadCopilot(bearerOf(request));
    if (verdict === 'unauthorized') {
      return refuse(
        401,
        { error: 'unauthorized', message: COPILOT_ENGINE_VOICE.staffOnly },
        { 'www-authenticate': 'Bearer' },
      );
    }
    if (verdict === 'forbidden') {
      return refuse(403, { error: 'forbidden', message: COPILOT_ENGINE_VOICE.notAllowed });
    }
    const players = [...deps.limits.player.live()]
      .sort((a, b) => b.today - a.today || a.playerKey.localeCompare(b.playerKey))
      .slice(0, 50);
    const body: CopilotLiveCounters = {
      scope: 'instance',
      startedAt: new Date(counters.startedAt).toISOString(),
      now: new Date(deps.now()).toISOString(),
      status: await statusBody(),
      sharedLimits: deps.sharedLimits === true,
      limits: {
        playerPerMinute: T.playerPerMinute,
        playerPerDay: T.playerPerDay,
        playerTokensPerDay: T.playerTokensPerDay,
        allTokensPerDay: T.allTokensPerDay,
        ipPerMinute: T.ipPerMinute,
        ipPerDay: T.ipPerDay,
      },
      totals: {
        questions: counters.questions,
        modelAnswered: counters.modelAnswered,
        fallbacks: { ...counters.fallbacks },
        inputTokens: counters.inputTokens,
        outputTokens: counters.outputTokens,
        refusedTools: counters.refusedTools,
        addressRefusals: counters.addressRefusals,
      },
      latencyMs: counters.latencyMs(),
      players,
    };
    return new Response(JSON.stringify(body), { status: 200, headers: JSON_HEADERS });
  }

  /** Why the model may not answer this one, or null when it may. */
  async function gate(playerId: string, smarter: boolean): Promise<CopilotFallbackReason | null> {
    if (!smarter) return 'not-asked';
    if (deps.provider === null) return 'no-key';
    if (await deps.flags.modelOff()) return 'kill-switch';
    const verdict = await deps.limits.player.take(playerId);
    if (verdict !== 'ok') return verdict;
    return null;
  }

  return async function handle(request: Request): Promise<Response> {
    if (request.method === 'GET') {
      return new URL(request.url).searchParams.get('view') === 'counters'
        ? liveCounters(request)
        : status();
    }
    if (request.method !== 'POST') {
      return refuse(
        405,
        { error: 'method', message: COPILOT_ENGINE_VOICE.badQuestion },
        { allow: 'GET, POST' },
      );
    }
    if (!sameOrigin(request)) {
      return refuse(403, { error: 'origin', message: COPILOT_ENGINE_VOICE.badQuestion });
    }
    const text = await readCapped(request, T.maxBodyBytes);
    if (text === null) {
      return refuse(413, { error: 'too-large', message: COPILOT_ENGINE_VOICE.tooLong });
    }
    const address = deps.limits.ip.take(addressOf(request));
    if (!address.ok) {
      counters.addressRefusals += 1;
      return refuse(
        429,
        {
          error: 'rate-limited',
          message: COPILOT_ENGINE_VOICE.rateLimited,
          retryAfter: address.retryAfter,
        },
        { 'retry-after': String(address.retryAfter) },
      );
    }
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      return refuse(400, { error: 'bad-request', message: COPILOT_ENGINE_VOICE.badQuestion });
    }
    const parsed = copilotRequestSchema.safeParse(json);
    if (!parsed.success) {
      return refuse(400, { error: 'bad-request', message: COPILOT_ENGINE_VOICE.badQuestion });
    }
    const asked = parsed.data;
    const started = deps.now();
    const context = toContext(asked.context);
    const knowledge = answerQuestion(asked.question, context, deps.places);
    const blocked = await gate(asked.playerId, asked.smarter);

    const providerRequest: ProviderRequest = {
      question: asked.question,
      context,
      history: asked.history,
      knowledge,
      places: deps.places,
      registry: deps.registry,
    };

    const body = new ReadableStream<Uint8Array>({
      start: async (controller) => {
        const encoder = new TextEncoder();
        const send = (event: CopilotEvent): void => controller.enqueue(encoder.encode(sse(event)));
        let reply: ProviderReply;
        let errorStatus: number | null = null;

        if (blocked !== null || deps.provider === null) {
          reply = {
            source: 'knowledge',
            answer: knowledge,
            fallback: blocked ?? 'no-key',
            usage: { inputTokens: 0, outputTokens: 0 },
            refusedTools: [],
          };
        } else {
          send({ type: 'status', phase: 'asking' });
          const abort = new AbortController();
          let timedOut = false;
          const timer = setTimeout(() => {
            timedOut = true;
            abort.abort();
          }, T.timeoutSeconds * 1000);
          const hangUp = (): void => abort.abort();
          request.signal.addEventListener('abort', hangUp);
          try {
            reply = await deps.provider.answer(providerRequest, abort.signal, {
              looking: () => send({ type: 'status', phase: 'looking' }),
            });
          } catch (error) {
            errorStatus = statusOf(error);
            reply = {
              source: 'knowledge',
              answer: knowledge,
              fallback: timedOut ? 'timeout' : 'provider-error',
              usage: { inputTokens: 0, outputTokens: 0 },
              refusedTools: [],
            };
          } finally {
            clearTimeout(timer);
            request.signal.removeEventListener('abort', hangUp);
          }
          deps.limits.player.spend(
            asked.playerId,
            reply.usage.inputTokens + reply.usage.outputTokens,
          );
        }

        if (reply.source === 'model') {
          for (const line of reply.answer.lines) send({ type: 'line', text: line });
          send({ type: 'answer', source: 'model', answer: toWire(reply.answer) });
        } else {
          const notice = NOTICE[reply.fallback];
          send({
            type: 'answer',
            source: 'knowledge',
            answer: toWire(reply.answer),
            fallback: reply.fallback,
            ...(notice === undefined ? {} : { notice }),
          });
        }
        if (deps.usage !== undefined) {
          await deps.usage.record({
            playerId: asked.playerId,
            model: reply.source === 'model',
            fallback: reply.source === 'knowledge' && asked.smarter,
            inputTokens: reply.usage.inputTokens,
            outputTokens: reply.usage.outputTokens,
            refusedTools: Math.min(100, reply.refusedTools.length),
          });
        }
        controller.close();

        const metric: CopilotMetric = {
          source: reply.source,
          fallback: reply.source === 'knowledge' ? reply.fallback : null,
          inputTokens: reply.usage.inputTokens,
          outputTokens: reply.usage.outputTokens,
          ms: deps.now() - started,
          questionChars: asked.question.length,
          refusedTools: reply.refusedTools.length,
          errorStatus,
        };
        counters.record(metric);
        deps.metric(metric);
      },
    });

    return new Response(body, {
      status: 200,
      headers: {
        'content-type': 'text/event-stream; charset=utf-8',
        'cache-control': 'no-store, no-transform',
        'x-accel-buffering': 'no',
        'x-content-type-options': 'nosniff',
      },
    });
  };
}
