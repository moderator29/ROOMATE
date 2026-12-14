/**
 * Nosy's numbers. Read by the knowledge layer now, by the interface and the
 * server route as they land (`docs/design/COPILOT.md` §5 and §9).
 */

export const COPILOT_TUNING = {
  /** Longest question accepted, in characters. Longer is cut, not refused. */
  maxQuestionChars: 280,
  /** Chips shown at the top of the sheet. */
  maxSuggestions: 3,
  /** Place cards in one answer, so an answer fits a 390 px tall sheet. */
  maxPlaceCards: 4,
  /** Job cards in one answer. */
  maxJobCards: 3,
  /** Seconds the player is still before a quiet hint may show. */
  hintAfterStillSeconds: 20,
  /** Sim minutes between two hints, at least. */
  hintGapSimMinutes: 10,
  /** Seconds a hint stays before it fades. */
  hintShowSeconds: 6,
  /** Model questions per session per minute, and per day. */
  modelPerMinute: 6,
  modelPerDay: 60,
  /** Past this many seconds the local answer is shown instead. */
  modelTimeoutSeconds: 8,
  /** Earlier turns sent with a model question, at most. */
  modelHistoryTurns: 4,
} as const;
