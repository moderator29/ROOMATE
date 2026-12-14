/**
 * The wire contract of Nosy's server route, `POST /api/copilot`
 * (`docs/design/COPILOT.md` §9, `packages/copilot`).
 *
 * The client sends one question, the context its privacy switches allow and
 * at most a few earlier turns. The server validates all of it here before it
 * reads a word, and answers with a stream of server-sent events, the last of
 * which is always one answer: from the model when it was allowed and passed
 * every check, from the knowledge layer otherwise.
 *
 * Ids in an answer are plain strings here, because this package sits below
 * the content that names them. The client checks them against content before
 * it draws anything (`apps/client/src/copilot/api.ts`).
 */

import { z } from 'zod';

/** Longest question the route reads. Matches `COPILOT_TUNING.maxQuestionChars`. */
export const COPILOT_QUESTION_MAX = 280;
/** Earlier turns a request may carry. Matches `COPILOT_TUNING.modelHistoryTurns`. */
export const COPILOT_HISTORY_MAX = 4;

const int = (min: number, max: number) => z.number().int().min(min).max(max);
const recordId = z
  .string()
  .min(1)
  .max(160)
  .regex(/^[a-z0-9][a-z0-9/_-]*$/, 'A record id is lower case letters, digits, / - _');

/**
 * What Nosy may read about the player. Strict: a key the schema does not
 * name is refused, so nothing beyond what the switches allow can ride along
 * (another player's data, chat, an email).
 */
export const copilotContextWireSchema = z
  .object({
    clock: z.object({ day: int(0, 1_000_000), minuteOfDay: z.number().min(0).max(1440) }).strict(),
    placeId: recordId.optional(),
    money: z
      .object({
        balanceMinor: int(-1_000_000_000, 1_000_000_000),
        rentPaidThroughDay: int(0, 1_000_000),
      })
      .strict()
      .optional(),
    work: z
      .object({
        papers: z.array(z.object({ id: recordId, issuedDay: int(0, 1_000_000) }).strict()).max(32),
        level: int(0, 1000),
        doneToday: z.array(recordId).max(64),
        shiftsToday: int(0, 1000),
        oddToday: int(0, 1000),
      })
      .strict()
      .optional(),
  })
  .strict();

export type CopilotContextWire = z.infer<typeof copilotContextWireSchema>;

export const copilotHistoryTurnSchema = z
  .object({
    from: z.enum(['player', 'nosy']),
    text: z.string().max(COPILOT_QUESTION_MAX),
  })
  .strict();

export const copilotRequestSchema = z
  .object({
    question: z.string().trim().min(1).max(COPILOT_QUESTION_MAX),
    context: copilotContextWireSchema,
    history: z.array(copilotHistoryTurnSchema).max(COPILOT_HISTORY_MAX).default([]),
    /** An anonymous, per-device id, for the per-player limits. Never an account email. */
    playerId: z
      .string()
      .min(8)
      .max(64)
      .regex(/^[A-Za-z0-9_-]+$/),
    /**
     * The "Smarter answers" switch (`COPILOT.md` §8). Only `true` lets the
     * question reach the model; anything else is answered by the knowledge
     * layer.
     */
    smarter: z.boolean().default(false),
  })
  .strict();

export type CopilotRequest = z.infer<typeof copilotRequestSchema>;
export type CopilotRequestInput = z.input<typeof copilotRequestSchema>;

/* ------------------------------------------------------------- answers */

const citationWireSchema = z.object({ source: z.string(), id: z.string() }).strict();

const cardWireSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('place'), placeId: z.string(), here: z.boolean() }).strict(),
  z
    .object({
      kind: z.literal('job'),
      job: z.enum(['shift', 'odd-job']),
      jobId: z.string(),
      placeId: z.string(),
      availability: z.enum(['now', 'later', 'shut', 'unknown']),
      eligible: z.boolean().optional(),
    })
    .strict(),
  z
    .object({
      kind: z.literal('money'),
      balanceMinor: z.number().int().optional(),
      rentMinor: z.number().int(),
      rentDay: z.number().int().optional(),
      shortMinor: z.number().int().optional(),
    })
    .strict(),
  z.object({ kind: z.literal('control'), controlId: z.string() }).strict(),
]);

const proposalWireSchema = z.discriminatedUnion('consequential', [
  z
    .object({
      action: z.string(),
      target: citationWireSchema,
      consequential: z.literal(true),
      confirm: z.literal('required'),
    })
    .strict(),
  z
    .object({
      action: z.string(),
      target: citationWireSchema,
      consequential: z.literal(false),
      confirm: z.literal('none'),
    })
    .strict(),
]);

export const copilotAnswerWireSchema = z
  .object({
    kind: z.enum(['answer', 'not-found', 'dunno']),
    topic: z.string().nullable(),
    lines: z.array(z.string().max(400)).max(12),
    cards: z.array(cardWireSchema).max(12),
    citations: z.array(citationWireSchema).max(48),
    proposals: z.array(proposalWireSchema).max(16),
  })
  .strict();

export type CopilotAnswerWire = z.infer<typeof copilotAnswerWireSchema>;

/**
 * Why an answer came from the knowledge layer and not the model. The client
 * shows a line only for `rate-limited` and `timeout`; the others are silent
 * (`COPILOT.md` §7: "Nosy answers from the knowledge layer and says nothing
 * about models").
 */
export const copilotFallbackReasonSchema = z.enum([
  'not-asked',
  'no-key',
  'kill-switch',
  'rate-limited',
  'budget',
  'timeout',
  'provider-error',
  'refused',
  'rejected',
]);

export type CopilotFallbackReason = z.infer<typeof copilotFallbackReasonSchema>;

/* -------------------------------------------------------------- events */

/** One server-sent event. The stream always ends with exactly one `answer`. */
export const copilotEventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('status'), phase: z.enum(['asking', 'looking']) }).strict(),
  z.object({ type: z.literal('line'), text: z.string().max(400) }).strict(),
  z
    .object({
      type: z.literal('answer'),
      source: z.enum(['model', 'knowledge']),
      answer: copilotAnswerWireSchema,
      fallback: copilotFallbackReasonSchema.optional(),
      /** A line from `COPILOT_ENGINE_VOICE` to show above the answer, when one applies. */
      notice: z.string().max(120).optional(),
    })
    .strict(),
]);

export type CopilotEvent = z.infer<typeof copilotEventSchema>;

/** The body of a refusal that is not a stream (bad input, too many requests). */
export const copilotRefusalSchema = z
  .object({
    error: z.enum([
      'bad-request',
      'too-large',
      'rate-limited',
      'method',
      'origin',
      'unauthorized',
      'forbidden',
      'not-configured',
    ]),
    message: z.string().max(120),
    /** Seconds to wait before asking again, for `rate-limited`. */
    retryAfter: z.number().int().min(0).optional(),
  })
  .strict();

export type CopilotRefusal = z.infer<typeof copilotRefusalSchema>;

/** Status the admin panel reads (`GET /api/copilot`). No secret, ever. */
export const copilotStatusSchema = z
  .object({
    model: z.enum(['on', 'off']),
    reason: z.enum(['ready', 'no-key', 'kill-switch']),
    modelId: z.string(),
  })
  .strict();

export type CopilotStatus = z.infer<typeof copilotStatusSchema>;

/**
 * The admin panel's live counters (`GET /api/copilot?view=counters`), read
 * with a staff session and checked in Postgres (`staff_can('copilot.read')`).
 *
 * Counts from the one running copy of the route that answered: copies share
 * no memory, so these are a live sample, and the day's whole picture is
 * `staff_copilot_usage` (`docs/design/ADMIN.md` §4). Counts only, never text.
 */
export const copilotLiveCountersSchema = z
  .object({
    scope: z.literal('instance'),
    startedAt: z.string(),
    now: z.string(),
    status: copilotStatusSchema,
    /** True when player allowances are counted in the shared database row. */
    sharedLimits: z.boolean(),
    limits: z
      .object({
        playerPerMinute: z.number().int(),
        playerPerDay: z.number().int(),
        playerTokensPerDay: z.number().int(),
        allTokensPerDay: z.number().int(),
        ipPerMinute: z.number().int(),
        ipPerDay: z.number().int(),
      })
      .strict(),
    totals: z
      .object({
        questions: z.number().int(),
        modelAnswered: z.number().int(),
        fallbacks: z.partialRecord(copilotFallbackReasonSchema, z.number().int()),
        inputTokens: z.number().int(),
        outputTokens: z.number().int(),
        refusedTools: z.number().int(),
        addressRefusals: z.number().int(),
      })
      .strict(),
    latencyMs: z
      .object({ p50: z.number().int(), p90: z.number().int(), samples: z.number().int() })
      .strict(),
    /** Busiest first, at most 50: this copy's count for each player. */
    players: z
      .array(
        z
          .object({
            playerKey: z.string(),
            thisMinute: z.number().int(),
            today: z.number().int(),
            tokensToday: z.number().int(),
          })
          .strict(),
      )
      .max(50),
  })
  .strict();

export type CopilotLiveCounters = z.infer<typeof copilotLiveCountersSchema>;
