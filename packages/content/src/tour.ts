/**
 * The first tour's own numbers (`apps/client/src/game/tour.ts`). It shows a
 * new player round, and it must never keep the flat's comedy from him.
 */
export const TOUR = {
  /** Seconds of play a card he does nothing about stays up before it steps aside. */
  cardSeconds: 60,
  /** Sim minutes he is left alone after the last card: fifteen seconds. */
  afterMinutes: 10,
  /**
   * Sim minutes into a new life after which the tour holds nothing back,
   * whatever is left of it: three minutes of play.
   */
  holdsUntilMinutes: 120,
  /** Seconds into any visit after which scenes no longer wait for his first step. */
  firstStepSeconds: 180,
  /** On the last card he is on his own: this far walked, in metres, and it goes. */
  freeplayMetres: 1,
  /** How long a card takes to ease out, in milliseconds. */
  leaveMs: 260,
} as const;
