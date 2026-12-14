/**
 * Where a job leads.
 *
 * The founder's note of 8 December asks for careers rather than buttons that
 * pay: a job should say who you work for, what it asks, what you will
 * actually be doing, and what is above it. The first three are already in
 * the data. This is the fourth, and it is *derived* rather than authored,
 * because an authored ladder is a promise the economy has not made: the
 * rungs here are the shifts that really exist, in the order their pay really
 * runs, with the level they really ask for.
 *
 * Pure, so it is tested without a browser. It decides nothing — a rung is
 * something to want, not something granted.
 */

import { SHIFTS, type ShiftDef } from '@roomate/content';

/**
 * The shift one step above this one: the least well paid of those that pay
 * better. `null` at the top of the ladder, which is said out loud rather
 * than left as an empty space.
 *
 * Ties are broken by id so the answer is the same every render; two shifts
 * on the same pay would otherwise swap places between two visits and read as
 * a ladder that moves.
 */
export function nextRung(shift: ShiftDef, all: readonly ShiftDef[] = SHIFTS): ShiftDef | null {
  const above = all
    .filter((other) => other.payMinor > shift.payMinor)
    .sort((a, b) =>
      a.payMinor === b.payMinor ? a.id.localeCompare(b.id) : a.payMinor - b.payMinor,
    );
  return above[0] ?? null;
}
