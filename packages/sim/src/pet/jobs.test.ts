/**
 * The jobs ledger: what the cat left, and who actually dealt with it.
 */

import { describe, expect, it } from 'vitest';
import { catJob } from '@roomate/content';
import {
  addCatGrievance,
  addCatJob,
  catJobsCleared,
  catJobsClearedBy,
  catJobsOverShare,
  clearCatJob,
  createCatLedger,
  openCatJobs,
  staleCatJobs,
} from './jobs.js';
import { catBondDeltas } from './grievance.js';

const FLAT = ['boss', 'billpayer', 'freeloader'] as const;

describe('a job the cat left', () => {
  it('sits there until somebody does it', () => {
    const left = addCatJob(createCatLedger(), 'sweep', 3);
    expect(openCatJobs(left)).toHaveLength(1);
    expect(openCatJobs(left, 'sweep')).toHaveLength(1);
    expect(openCatJobs(left, 'tray')).toHaveLength(0);
  });

  it('can be outstanding more than once', () => {
    /* Red if the ledger starts collapsing jobs by kind: two broken mugs are
       two sweeps, and a flat that only ever sees one is lying. */
    let ledger = addCatJob(createCatLedger(), 'sweep', 1);
    ledger = addCatJob(ledger, 'sweep', 1);
    expect(openCatJobs(ledger, 'sweep')).toHaveLength(2);
  });

  it('credits whoever cleared it, by name', () => {
    /* This is the whole reason the ledger exists rather than a counter. */
    const left = addCatJob(createCatLedger(), 'fur', 2);
    const done = clearCatJob(left, 'fur', 'boss');
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(catJobsClearedBy(done.value.ledger, 'boss')).toBe(1);
    expect(catJobsClearedBy(done.value.ledger, 'freeloader')).toBe(0);
    expect(openCatJobs(done.value.ledger)).toHaveLength(0);
  });

  it('puts back exactly what its definition says', () => {
    const left = addCatJob(createCatLedger(), 'sweep', 2);
    const done = clearCatJob(left, 'sweep', 'boss');
    if (!done.ok) throw new Error('the sweep refused');
    expect(done.value.cleanlinessRestore).toBe(catJob('sweep').cleanlinessRestore);
    expect(done.value.minutes).toBe(catJob('sweep').minutes);
  });

  it('refuses rather than quietly doing nothing', () => {
    /* Red if `clearCatJob` starts returning ok on an empty ledger. */
    const refused = clearCatJob(createCatLedger(), 'tray', 'boss');
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.reason).toBe('no-job');
  });

  it('clears the oldest of a kind first', () => {
    let ledger = addCatJob(createCatLedger(), 'wipe', 1);
    ledger = addCatJob(ledger, 'wipe', 5);
    const done = clearCatJob(ledger, 'wipe', 'boss');
    if (!done.ok) throw new Error('the wipe refused');
    expect(done.value.ledger.open.map((job) => job.madeOnDay)).toEqual([5]);
  });
});

describe('a job left overnight', () => {
  it('counts as stale once a day has turned, and not before', () => {
    /* Written with literal days on purpose. Saying `4 + CAT.bond.staleAfterDays`
       would restate the dial instead of testing it, and would stay green if
       the dial were moved to a fortnight. The rule is overnight: the tray you
       walked past yesterday is the tray somebody resents you for today. */
    const left = addCatJob(createCatLedger(), 'tray', 4);
    expect(staleCatJobs(left, 4), 'stale the same day it was made').toHaveLength(0);
    expect(staleCatJobs(left, 5), 'not stale the morning after').toHaveLength(1);
    expect(staleCatJobs(left, 11), 'stale a week later').toHaveLength(1);
  });

  it('charges the owner for it, which is the whole joke', () => {
    /* Rule 3 of `grievance.ts`. Without this the tray could sit there for a
       week and cost the raccoon who brought the cat home precisely nothing. */
    const left = addCatJob(createCatLedger(), 'tray', 4);
    const sameDay = catBondDeltas({
      ledger: left,
      ownerId: 'freeloader',
      viewerId: 'freeloader',
      residents: [...FLAT],
      day: 4,
    });
    const morningAfter = catBondDeltas({
      ledger: left,
      ownerId: 'freeloader',
      viewerId: 'freeloader',
      residents: [...FLAT],
      day: 5,
    });
    expect(sameDay.filter((d) => d.moverId === 'cat-job-left')).toHaveLength(0);
    expect(morningAfter.filter((d) => d.moverId === 'cat-job-left').length).toBeGreaterThan(0);
  });

  it('stops being stale the moment it is done', () => {
    const left = addCatJob(createCatLedger(), 'tray', 1);
    const done = clearCatJob(left, 'tray', 'billpayer');
    if (!done.ok) throw new Error('the tray refused');
    expect(staleCatJobs(done.value.ledger, 9)).toHaveLength(0);
  });
});

describe('who is doing more than their share', () => {
  it('is nobody when the work is even', () => {
    let ledger = createCatLedger();
    for (const who of FLAT) {
      ledger = addCatJob(ledger, 'fur', 1);
      const done = clearCatJob(ledger, 'fur', who);
      if (!done.ok) throw new Error('a job refused');
      ledger = done.value.ledger;
    }
    for (const who of FLAT) {
      expect(catJobsOverShare(ledger, who, FLAT)).toBe(0);
    }
    expect(catJobsCleared(ledger)).toBe(3);
  });

  it('is the one who did all of it when nobody else helped', () => {
    /* Three jobs, one raccoon: a share of one, so two over. Red if the
       share stops being divided by the people in the flat. */
    let ledger = createCatLedger();
    for (let i = 0; i < 3; i += 1) {
      ledger = addCatJob(ledger, 'fur', 1);
      const done = clearCatJob(ledger, 'fur', 'boss');
      if (!done.ok) throw new Error('a job refused');
      ledger = done.value.ledger;
    }
    expect(catJobsOverShare(ledger, 'boss', FLAT)).toBe(2);
    expect(catJobsOverShare(ledger, 'freeloader', FLAT)).toBe(0);
  });

  it('is nobody at all in an empty flat', () => {
    expect(catJobsOverShare(createCatLedger(), 'boss', [])).toBe(0);
  });
});

describe('the grievance count', () => {
  it('rises and never resets, so a bond reads the whole tenancy', () => {
    const ledger = addCatGrievance(addCatGrievance(createCatLedger()));
    expect(ledger.grievances).toBe(2);
    expect(addCatJob(ledger, 'sweep', 1).grievances).toBe(2);
  });
});
