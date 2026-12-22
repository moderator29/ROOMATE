/**
 * The one rule the work store owns that `packages/sim` cannot check: what a
 * stored week of work is allowed to be when it is read back off a device.
 *
 * Everything else about a shift — the hours, the pay, the Roster — is the
 * simulation's and is tested there.
 */

import { describe, expect, it } from 'vitest';
import { mayStart, parseWork, payFor, workLeft } from './workStore.ts';

describe('what a job started now earns', () => {
  const some = { shifts: 1, oddJobs: 1 };
  const none = { shifts: 0, oddJobs: 0 };

  it('is the wage while there is one, then half the experience, then the score', () => {
    expect(payFor('shift', { paid: some, practice: some })).toBe('paid');
    expect(payFor('shift', { paid: none, practice: some })).toBe('practice');
    expect(payFor('odd', { paid: none, practice: none })).toBe('score-only');
    // Nobody has said, which is not a yes.
    expect(payFor('odd', { paid: null, practice: some })).toBe('practice');
    // Each kind has its own count.
    expect(payFor('odd', { paid: { shifts: 0, oddJobs: 1 }, practice: none })).toBe('paid');
    expect(payFor('shift', { paid: { shifts: 0, oddJobs: 1 }, practice: none })).toBe('score-only');
  });

  it('counts a full day from this device’s own week where this device pays', () => {
    const week = {
      payLeft: 'device',
      practised: { shifts: 1, oddJobs: 0 },
      day: 4,
      shiftsToday: 2,
      oddToday: 1,
    } as const;
    expect(workLeft(week, 4)).toEqual({
      paid: { shifts: 0, oddJobs: 3 },
      practice: { shifts: 1, oddJobs: 4 },
    });
    expect(workLeft(week, 5).paid).toEqual({ shifts: 2, oddJobs: 4 });
  });

  it('lets a full day go on as practice, and no other refusal', () => {
    expect(mayStart({ ok: false, refusal: 'day-full' })).toEqual({ ok: true });
    expect(mayStart({ ok: false, refusal: 'no-level' })).toEqual({
      ok: false,
      refusal: 'no-level',
    });
  });
});

describe('reading a stored week of work', () => {
  it('reads a sound one back as it was written', () => {
    const stored = {
      roster: { rosterId: 'hall-books', signedDay: 3, misses: 1, lastPaidDay: 4 },
      day: 5,
      doneToday: ['hall-porter'],
      shiftsToday: 1,
      oddToday: 2,
      rosterWorked: [3, 4],
      shiftsWorked: 9,
      oddWorked: 14,
      timesLate: 2,
      timesWalkedOut: 1,
      earnedMinor: 125_000,
      siteShifts: { 'hall-books': 9 },
      best: { 'hall-porter': 67 },
    };
    expect(parseWork(stored)).toEqual(stored);
  });

  it('migrates a week stored before standing was counted per site', () => {
    /*
     * `siteShifts` arrived with the pay rise, which is counted per employer
     * rather than per city. A device that stored a week before it existed
     * must still read back — as a week with no site history, not as a
     * cleared week. Losing somebody's job because we added a field is the
     * failure this guards.
     */
    const before = {
      roster: { rosterId: 'hall-books', signedDay: 3, misses: 1, lastPaidDay: 4 },
      day: 5,
      doneToday: ['hall-porter'],
      shiftsToday: 1,
      oddToday: 2,
      rosterWorked: [3, 4],
      shiftsWorked: 9,
      oddWorked: 14,
      timesLate: 2,
      timesWalkedOut: 1,
      earnedMinor: 125_000,
    };
    const parsed = parseWork(before);
    expect(parsed.siteShifts).toEqual({});
    /* The job and the week behind it survive the migration untouched. */
    expect(parsed.roster?.rosterId).toBe('hall-books');
    expect(parsed.shiftsWorked).toBe(9);
    expect(parsed.earnedMinor).toBe(125_000);
  });

  it('loses one bad field, not the standing job behind it', () => {
    const parsed = parseWork({
      roster: { rosterId: 'hall-books', signedDay: 3, misses: 0, lastPaidDay: 4 },
      day: 'tuesday',
      doneToday: 'everything',
      shiftsToday: -4,
      oddToday: 1.5,
      rosterWorked: [3],
      shiftsWorked: 9,
      oddWorked: 0,
      timesLate: 0,
      timesWalkedOut: 0,
      earnedMinor: 100,
    });
    expect(parsed.roster?.rosterId).toBe('hall-books');
    expect(parsed.day).toBe(0);
    expect(parsed.doneToday).toEqual([]);
    expect(parsed.shiftsToday).toBe(0);
    expect(parsed.oddToday).toBe(0);
    expect(parsed.earnedMinor).toBe(100);
  });

  it('falls back whole when the save is not a save at all', () => {
    for (const junk of [null, 'nonsense', 42, []]) {
      const parsed = parseWork(junk);
      expect(parsed.roster).toBeNull();
      expect(parsed.doneToday).toEqual([]);
      expect(parsed.earnedMinor).toBe(0);
    }
  });

  it('never reads back a negative wage or a negative count', () => {
    const parsed = parseWork({ earnedMinor: -500, shiftsWorked: -2, timesLate: -1 });
    expect(parsed.earnedMinor).toBe(0);
    expect(parsed.shiftsWorked).toBe(0);
    expect(parsed.timesLate).toBe(0);
  });
});
