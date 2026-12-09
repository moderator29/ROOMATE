/**
 * Reading a decision back as a motive.
 *
 * Lesson 7 of the experience references: the game says *why* a character
 * acted, in one plain sentence, beside the act. The whole value of it is
 * that it is free — every input is state the flat already computed when it
 * chose the goal, so this file simulates nothing. It picks a cause out of
 * conditions that are already true, in a fixed priority order, and then the
 * raccoon's personality picks which of the written phrasings is its voice.
 *
 * The priority order, and why: a need in the critical band is the only
 * motive there is, so it comes first. A grievance beats a middling meter,
 * because "somebody left that" is a reason and "tidy pressure 0.6" is not.
 * Company explains sitting down better than a social meter does. Habit is
 * last and always available, because a raccoon is never doing something for
 * no reason at all — the schedule is a reason.
 *
 * No clock, no dice, no state: the same agent and the same goal give the same
 * sentence on the server, on both clients and in a test. The personality
 * indexes the phrasing rather than rolling for it on purpose, so a raccoon
 * explains itself consistently and a player learns its voice.
 */

import {
  GOAL_NEED,
  NEEDS,
  REASON,
  personalityVoice,
  reasonLines,
  type GoalId,
  type PersonalityId,
  type ReasonCause,
} from '@roomate/content';
import { grievanceCount } from './memory.js';
import type { Grievance } from './types.js';
import type { Needs } from '../needs/needs.js';

/** Everything a motive is read from. All of it already exists at decision time. */
export interface ReasonInput {
  readonly goal: GoalId;
  readonly personality: PersonalityId;
  readonly needs: Needs;
  /** What this raccoon is holding against anybody, for the tidy grudge. */
  readonly grievances: readonly Grievance[];
  /** Sim day, for the grievance decay window. */
  readonly day: number;
  /** How many other raccoons are inside `AI.companyMetres` of this one. */
  readonly company: number;
  /**
   * True when the flat itself is the pressure: washing up left out, or the
   * place gone grim, or rent close. The goals with no meter of their own —
   * `tidy` and `work` — are the ones that read it.
   */
  readonly housePressed?: boolean;
}

export interface Reason {
  readonly cause: ReasonCause;
  /** Twelve words or fewer, in this raccoon's own voice. */
  readonly line: string;
}

/** How many live grievances this raccoon holds against anybody at all. */
function grudgesHeld(input: ReasonInput): number {
  const about = new Set(input.grievances.map((g) => g.aboutId));
  let held = 0;
  for (const aboutId of about) held += grievanceCount(input.grievances, aboutId, input.day);
  return held;
}

/**
 * Which cause fired, in priority order. Always answers: `habit` is written
 * for every goal, so there is no state with no motive.
 */
export function reasonCause(input: ReasonInput): ReasonCause {
  const need = GOAL_NEED[input.goal];
  const value = need === null ? null : input.needs[need];

  if (value !== null && value < NEEDS.criticalBelow && reasonLines(input.goal, 'critical')) {
    return 'critical';
  }
  if (grudgesHeld(input) > 0 && reasonLines(input.goal, 'grudge')) return 'grudge';
  if (value !== null && value <= REASON.lowAtOrUnder && reasonLines(input.goal, 'low')) {
    return 'low';
  }
  if (input.company > 0 && reasonLines(input.goal, 'company')) return 'company';
  // `tidy` and `work` have no meter of their own — `GOAL_NEED` is null for
  // both, because one reads the state of the flat and the other reads the
  // rent. `housePressed` is that reading, handed in by the caller from the
  // mess list and the household it already has open.
  if (value === null && input.housePressed && reasonLines(input.goal, 'low')) return 'low';
  return 'habit';
}

/** Why this raccoon is doing this, in its own words. */
export function reasonFor(input: ReasonInput): Reason {
  const cause = reasonCause(input);
  const lines = reasonLines(input.goal, cause) ?? reasonLines(input.goal, 'habit') ?? [];
  const at = personalityVoice(input.personality) % Math.max(1, lines.length);
  const line = lines[at] ?? lines[0];
  // `habit` is required on every goal and every list is written with four
  // entries, so the fallback below is unreachable; it is here because a
  // non-null assertion would be worse.
  if (line === undefined) throw new Error(`No reason is written for ${input.goal}.`);
  return { cause, line };
}
