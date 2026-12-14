/**
 * The numbers and words of Nosy's server engine: the route that may ask a
 * language model to rephrase what the knowledge layer found
 * (`docs/design/COPILOT.md` §7 and §9, `packages/copilot`).
 *
 * Every limit and cap lives here so it can change without touching code.
 * The model is a choice, not a constant: `DECISIONS.md` (14 December, Lane
 * 24b) says why the fast tier is the default.
 */

export const COPILOT_ENGINE_TUNING = {
  /**
   * The model. A short in-game helper that only rephrases grounded facts
   * needs speed and low cost far more than depth, so the fast tier.
   */
  model: 'claude-haiku-5-5',
  /** Thinking depth. Low: the answer is three short lines from known facts. */
  effort: 'low',
  /** Output cap for one model turn, thinking included. */
  maxOutputTokens: 1024,
  /** Model turns in one question (tool calls then the reply), at most. */
  maxModelTurns: 3,
  /** Whole question, model and tools, before the knowledge answer is sent instead. */
  timeoutSeconds: 8,

  /** One player's model questions. Past either, answers are local. */
  playerPerMinute: 6,
  playerPerDay: 60,
  /** One address's requests of any kind. Past either, the route answers 429. */
  ipPerMinute: 30,
  ipPerDay: 600,
  /** One player's model tokens a day (input plus output). */
  playerTokensPerDay: 40_000,
  /**
   * Model tokens a day for everyone together, per running instance. At the
   * fast tier's price a full day of this is small change; the account's own
   * spend limit is the hard backstop (`docs/DEPLOY.md`).
   */
  allTokensPerDay: 3_000_000,

  /** Largest request body accepted, in bytes. */
  maxBodyBytes: 4096,
  /** Longest earlier turn sent along, in characters. */
  maxHistoryTurnChars: 280,
  /** Longest line Nosy may say from the model, in characters. */
  maxLineChars: 90,
  /** Lines from the model, at most. */
  maxLines: 3,
  /** Words a line may hold from the model (`CLAUDE.md` §6). */
  maxLineWords: 12,
  /**
   * Cards and actions one model reply may name. At least what the knowledge
   * layer itself can offer (four places, each with two actions; rent with
   * four jobs), or a faithful answer would be thrown away. The eval set
   * proves it (`packages/copilot/src/eval`).
   */
  maxReplyCards: 8,
  maxReplyActions: 8,
} as const;

/** What Nosy says when the engine, not the knowledge, is the story. */
export const COPILOT_ENGINE_VOICE = {
  rateLimited: 'That is a lot of questions. Give me a minute.',
  slow: 'Here is the short version.',
  badQuestion: 'I lost that one. Try asking again.',
  tooLong: 'That is a long one. Shorter, please.',
  unavailable: 'Nosy stepped out. Ask again in a moment.',
  /* The admin panel's live counters. */
  staffOnly: 'Staff only. Sign in with a staff account.',
  notAllowed: 'Your role cannot read the copilot counters.',
  adminNotSetUp: 'The admin database is not set up for the copilot yet.',
} as const;

export type CopilotEngineVoiceId = keyof typeof COPILOT_ENGINE_VOICE;
