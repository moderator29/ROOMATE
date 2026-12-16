/**
 * The first 15 minutes, as data (`docs/design/first-15-minutes.md`).
 *
 * Each beat has the latest second it should land by and the thing the player
 * does that completes it. `firstSessionBeat` in `packages/sim` says which beat
 * is due: the first one not yet done. A beat the player reaches early is
 * simply done early, never forced; a beat that runs late is flagged so the
 * flat can nudge (point at the chore, stage the gag).
 */

export const FIRST_SESSION_BEAT_IDS = [
  'hook',
  'quick-win',
  'roommate-gag',
  'prank-back',
  'rent-pressure',
  'invite',
] as const;

export type FirstSessionBeatId = (typeof FIRST_SESSION_BEAT_IDS)[number];

/** What the player has done, as the flat already records it. */
export type FirstSessionDeed =
  'saw-opening' | 'chore-done' | 'was-pranked' | 'pranked' | 'saw-rent' | 'saw-invite';

export interface FirstSessionBeat {
  readonly id: FirstSessionBeatId;
  /** Seconds into the first session it should have landed by. */
  readonly bySeconds: number;
  /** The deed that completes it. */
  readonly doneBy: FirstSessionDeed;
}

export const FIRST_SESSION_BEATS: readonly FirstSessionBeat[] = [
  /* The flat is already in motion: the 3am fridge thief and his excuse. */
  { id: 'hook', bySeconds: 30, doneBy: 'saw-opening' },
  /* One chore an arm's length away: a win that is not money. */
  { id: 'quick-win', bySeconds: 120, doneBy: 'chore-done' },
  /* A roommate's harmless gag on the player. */
  { id: 'roommate-gag', bySeconds: 300, doneBy: 'was-pranked' },
  /* The player gets his own back. */
  { id: 'prank-back', bySeconds: 480, doneBy: 'pranked' },
  /* The real rent and the real days left. */
  { id: 'rent-pressure', bySeconds: 720, doneBy: 'saw-rent' },
  /* The empty bed in the spare room. */
  { id: 'invite', bySeconds: 900, doneBy: 'saw-invite' },
];
