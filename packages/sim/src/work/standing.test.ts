/**
 * Standing at a site, and the pay rise it carries.
 *
 * The founder asked for a pay rise for a rung climbed. These are the facts
 * the job sheet is allowed to promise: it is earned at one employer, it is
 * named rather than numbered, it tops out, and it reaches the payslip as a
 * figure rather than as a refusal.
 */

import { describe, expect, it } from 'vitest';
import { STANDING, WORK, SHIFTS } from '@roomate/content';
import { payForShift } from './shifts.js';
import { standingAt } from './standing.js';

const SHIFT = SHIFTS[0];

describe('standing at a site', () => {
  it('starts everybody on the bottom rung, paying the rate on the card', () => {
    const first = standingAt(0);
    expect(first.rung).toBe(0);
    expect(first.risePct).toBe(100);
    expect(first.name).toBe(STANDING.rungs[0]);
    expect(first.nextIn).toBe(STANDING.shiftsPerRung);
  });

  it('climbs a rung for every run of shifts at the same site', () => {
    const climbed = standingAt(STANDING.shiftsPerRung);
    expect(climbed.rung).toBe(1);
    expect(climbed.risePct).toBe(100 + STANDING.risePctPerRung);
    expect(climbed.name).toBe(STANDING.rungs[1]);
  });

  it('tops out, and says so rather than counting for ever', () => {
    const top = standingAt(STANDING.shiftsPerRung * 100);
    expect(top.rung).toBe(STANDING.rungs.length - 1);
    expect(top.nextIn).toBeNull();
    expect(top.nextName).toBeNull();
  });

  it('pays a first day’s wage on a count that makes no sense', () => {
    expect(standingAt(-4).risePct).toBe(100);
  });
});

describe('the payslip', () => {
  it('pays an old hand more than a new one for the same shift', () => {
    expect(SHIFT).toBeDefined();
    if (SHIFT === undefined) return;
    const worked = { minutesLate: 0, grades: [], rostered: false } as const;
    const first = payForShift(SHIFT, worked);
    const old = payForShift(SHIFT, { ...worked, shiftsHere: STANDING.shiftsPerRung * 3 });
    expect(old.payMinor).toBeGreaterThan(first.payMinor);
    expect(first.risePct).toBe(100);
    expect(old.standing.name).toBe(STANDING.rungs[STANDING.rungs.length - 1]);
  });

  it('shows the rise as its own line, like every other share', () => {
    expect(SHIFT).toBeDefined();
    if (SHIFT === undefined) return;
    const slip = payForShift(SHIFT, {
      minutesLate: 0,
      grades: [],
      rostered: true,
      shiftsHere: STANDING.shiftsPerRung,
    });
    expect(slip.rosterPct).toBe(WORK.rosterBonusPct);
    expect(slip.risePct).toBe(100 + STANDING.risePctPerRung);
    /* Whole Coins, as every wage is: a payslip adds up to what the Jar gains. */
    expect(slip.payMinor % 100).toBe(0);
  });
});
