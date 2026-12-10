/**
 * Standing at a site: what the people who know you pay you.
 *
 * The founder asked for a pay rise for a rung climbed, and this is the rule
 * behind it. It is counted **per site**, out of the shifts actually worked
 * there, so going back to the same employer is what earns it — a number
 * that rose whatever you did would be a timer, not a career.
 *
 * Pure and small: it reads a count and returns the rung, the share it adds
 * and what the next rung costs. Nothing here knows about a screen, and
 * `payForShift` is still the only place a wage is worked out.
 */

import { STANDING } from '@roomate/content';

export interface Standing {
  /** 0 for a first day, up to one less than the number of rungs. */
  readonly rung: number;
  /** What this rung is called, in the employer's own words. */
  readonly name: string;
  /** Shifts worked at this site. */
  readonly shiftsWorked: number;
  /** The share of the pay this rung carries. 100 on a first day. */
  readonly risePct: number;
  /** Shifts still to work for the next rung, or null at the top. */
  readonly nextIn: number | null;
  /** What that next rung is called, or null at the top. */
  readonly nextName: string | null;
}

/** The top rung's index. Written once, so the names are the only list. */
const TOP = STANDING.rungs.length - 1;

/**
 * Where a raccoon stands at one site, from the shifts they have worked there.
 *
 * A count below zero is treated as none: a save that has been edited by
 * hand should pay a first day's wage, not crash a payslip.
 */
export function standingAt(shiftsWorked: number): Standing {
  const worked = Math.max(0, Math.floor(shiftsWorked));
  const rung = Math.min(TOP, Math.floor(worked / STANDING.shiftsPerRung));
  const name = STANDING.rungs[rung] ?? STANDING.rungs[0];
  const nextIn = rung >= TOP ? null : (rung + 1) * STANDING.shiftsPerRung - worked;
  return {
    rung,
    /* The array is a non-empty literal, so the fallback is unreachable; it
       is here rather than a non-null assertion because an unreachable
       branch costs nothing and a wrong assertion costs a wage. */
    name: name ?? 'New here',
    shiftsWorked: worked,
    risePct: 100 + rung * STANDING.risePctPerRung,
    nextIn,
    nextName: rung >= TOP ? null : (STANDING.rungs[rung + 1] ?? null),
  };
}
