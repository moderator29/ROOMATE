/**
 * How one roommate stands with you, in a single mark.
 *
 * Lesson 11 of the founder's experience references — *a row of characters,
 * one mark each* — lands on the roommate list, and the lesson is the hard
 * part, not the row: one mark, chosen for a reason the flat can defend. A
 * roster that drew a feeling per character out of nothing would be the same
 * lie as a reaction raised by a timer, which `hud/reactions.ts` already
 * refuses.
 *
 * So the mark is read off state the simulation already keeps, in the order a
 * person would read it: a raccoon who is out cold is asleep before he is
 * anything else; a live grievance outranks a warm memory, because being
 * annoyed with somebody is the loudest thing about standing near them; then
 * earned warmth; and a roommate you have not met yet is a question, which is
 * the same mark the greet prompt has always used for a stranger.
 *
 * Pure, like the rest of the package: four numbers in, one of the protocol's
 * four marks out, no clock and no RNG.
 */

import { CAST } from '@roomate/content';
import type { EmoteMark } from '@roomate/shared';

export interface StandingInput {
  /** Whether you have met them. A stranger is a question, whatever else. */
  readonly met: boolean;
  /** Their energy, 0 to 100. Under the threshold they are out cold. */
  readonly energy: number;
  /** Live grievances they hold about you. */
  readonly grievances: number;
  /** Live fond memories they hold of you. */
  readonly fondnesses: number;
  /** Warmth banked between you, 0 to 100. */
  readonly warmth: number;
}

/** The one mark the roster draws beside a roommate. */
export function castMark(input: StandingInput): EmoteMark {
  if (input.energy < CAST.asleepEnergyUnder) return 'zzz';
  if (!input.met) return 'question';
  if (input.grievances > input.fondnesses) return 'alert';
  if (input.fondnesses > 0 || input.warmth >= CAST.warmEnough) return 'heart';
  return 'question';
}
