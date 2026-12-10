/**
 * The grievance: what the cat does to the people who live with it.
 *
 * The founder's brief for this animal was household chaos the other
 * roommates suffer for, so these tests are about attribution — who the
 * flat blames, and who it quietly thinks better of.
 */

import { describe, expect, it } from 'vitest';
import { CAT, type CharacterId } from '@roomate/content';
import { catBondDeltas, catBondTotals } from './grievance.js';
import {
  addCatGrievance,
  addCatJob,
  clearCatJob,
  createCatLedger,
  type CatLedger,
} from './jobs.js';

const OWNER: CharacterId = 'freeloader';
const FLAT: readonly CharacterId[] = ['boss', 'billpayer', OWNER];

/** A ledger where `who` has cleared `count` of the cat's jobs. */
function cleanedBy(who: CharacterId, count: number, ledger = createCatLedger()): CatLedger {
  let out = ledger;
  for (let i = 0; i < count; i += 1) {
    out = addCatJob(out, 'fur', 1);
    const done = clearCatJob(out, 'fur', who);
    if (!done.ok) throw new Error('a job refused');
    out = done.value.ledger;
  }
  return out;
}

function chaos(times: number, ledger = createCatLedger()): CatLedger {
  let out = ledger;
  for (let i = 0; i < times; i += 1) out = addCatGrievance(out);
  return out;
}

describe('the raccoon who did not bring the cat', () => {
  it('is thought better of by everybody for doing its jobs', () => {
    /* Red if the over-share credit stops reaching the whole flat. */
    const deltas = catBondDeltas({
      ledger: cleanedBy('boss', 3),
      ownerId: OWNER,
      viewerId: 'boss',
      residents: FLAT,
      day: 1,
    });
    const earned = deltas.filter((entry) => entry.moverId === 'cat-cleaned-up');
    expect(earned.map((entry) => entry.with).sort()).toEqual(['billpayer', 'freeloader']);
    for (const entry of earned) expect(entry.delta).toBeGreaterThan(0);
  });

  it('gets nothing for doing its share and no more', () => {
    /* Three jobs split three ways is a share each. Red if the credit stops
       being measured against the split. */
    let ledger = cleanedBy('boss', 1);
    ledger = cleanedBy('billpayer', 1, ledger);
    ledger = cleanedBy(OWNER, 1, ledger);
    const deltas = catBondDeltas({
      ledger,
      ownerId: OWNER,
      viewerId: 'boss',
      residents: FLAT,
      day: 1,
    });
    expect(deltas.filter((entry) => entry.moverId === 'cat-cleaned-up')).toHaveLength(0);
  });

  it('blames the owner for the chaos, and nobody else', () => {
    /* This is the engine of the whole feature. Red if the owner stops being
       the one the grievance attaches to. */
    const deltas = catBondDeltas({
      ledger: chaos(4),
      ownerId: OWNER,
      viewerId: 'boss',
      residents: FLAT,
      day: 1,
    });
    const blame = deltas.filter((entry) => entry.moverId === 'cat-neglected');
    expect(blame).toHaveLength(1);
    expect(blame[0]?.with).toBe(OWNER);
    expect(blame[0]?.delta).toBe(4 * CAT.bond.perGrievance);
    expect(catBondTotals(deltas).billpayer).toBeUndefined();
  });

  it('blames the owner again for a tray nobody touched all day', () => {
    const ledger = addCatJob(createCatLedger(), 'tray', 1);
    const deltas = catBondDeltas({
      ledger,
      ownerId: OWNER,
      viewerId: 'boss',
      residents: FLAT,
      day: 1 + CAT.bond.staleAfterDays,
    });
    const left = deltas.filter((entry) => entry.moverId === 'cat-job-left');
    expect(left).toHaveLength(1);
    expect(left[0]?.delta).toBe(CAT.bond.perJobLeft);
  });

  it('is not blamed today for a job the cat left today', () => {
    const ledger = addCatJob(createCatLedger(), 'tray', 5);
    const deltas = catBondDeltas({
      ledger,
      ownerId: OWNER,
      viewerId: 'boss',
      residents: FLAT,
      day: 5,
    });
    expect(deltas.filter((entry) => entry.moverId === 'cat-job-left')).toHaveLength(0);
  });
});

describe('the owner', () => {
  it('is thought worse of by everybody in the flat', () => {
    /* Red if the owner's own view stops spreading the blame to the others. */
    const deltas = catBondDeltas({
      ledger: chaos(5),
      ownerId: OWNER,
      viewerId: OWNER,
      residents: FLAT,
      day: 1,
    });
    const blame = deltas.filter((entry) => entry.moverId === 'cat-neglected');
    expect(blame.map((entry) => entry.with).sort()).toEqual(['billpayer', 'boss']);
    for (const entry of blame) expect(entry.delta).toBeLessThan(0);
  });

  it('is forgiven a little for clearing up after it himself', () => {
    const ledger = chaos(2, cleanedBy(OWNER, 3));
    const totals = catBondTotals(
      catBondDeltas({ ledger, ownerId: OWNER, viewerId: OWNER, residents: FLAT, day: 1 }),
    );
    const earned = 2 * CAT.bond.perCleanUpOverShare;
    const blamed = 2 * CAT.bond.perGrievance;
    expect(totals.boss).toBe(earned + blamed);
  });
});

describe('the cat can only do so much damage', () => {
  it('stops at the floor however long it is ignored', () => {
    /* Red if the floor is dropped: a month of neglect would bury a bond on
       the cat's account alone, and bonds are meant to be about people. */
    const ledger = chaos(500, addCatJob(createCatLedger(), 'tray', 1));
    const totals = catBondTotals(
      catBondDeltas({ ledger, ownerId: OWNER, viewerId: 'boss', residents: FLAT, day: 40 }),
    );
    expect(totals.freeloader).toBe(CAT.bond.floor);
  });

  it('spends the floor on the chaos first, so the worse reason still shows', () => {
    const ledger = chaos(500, addCatJob(createCatLedger(), 'tray', 1));
    const deltas = catBondDeltas({
      ledger,
      ownerId: OWNER,
      viewerId: 'boss',
      residents: FLAT,
      day: 40,
    });
    expect(deltas.find((entry) => entry.moverId === 'cat-neglected')?.delta).toBe(CAT.bond.floor);
    expect(deltas.find((entry) => entry.moverId === 'cat-job-left')).toBeUndefined();
  });

  it('moves nothing at all when the cat has been kept properly', () => {
    const deltas = catBondDeltas({
      ledger: createCatLedger(),
      ownerId: OWNER,
      viewerId: 'boss',
      residents: FLAT,
      day: 9,
    });
    expect(deltas).toEqual([]);
  });

  it('never scores a bond with yourself', () => {
    const ledger = chaos(3, cleanedBy('boss', 4));
    const deltas = catBondDeltas({
      ledger,
      ownerId: OWNER,
      viewerId: 'boss',
      residents: FLAT,
      day: 4,
    });
    expect(deltas.some((entry) => entry.with === 'boss')).toBe(false);
  });
});
