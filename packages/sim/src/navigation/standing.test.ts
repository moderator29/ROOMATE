import { describe, expect, it } from 'vitest';
import {
  DESTINATION_LOCKS,
  STANDING_COPY,
  STANDING_ORDER,
  type DestinationLock,
} from '@roomate/content';
import { buildRegistry, defaultRegistryInput } from './registry.js';
import { lockIsMet, lockOn, standingCounts, standingOf, type UnlockState } from './standing.js';

const registry = buildRegistry(defaultRegistryInput());
const NOBODY: UnlockState = { papers: [], day: 1 };
const RESIDENT: UnlockState = { papers: ['resident-card'], day: 1 };

describe('how a destination stands', () => {
  it('NO UNBUILT PLACE OFFERS A JOURNEY', () => {
    let planned = 0;
    for (const record of registry.records) {
      const view = standingOf(record, DESTINATION_LOCKS, RESIDENT);
      if (view.standing === 'open') continue;
      expect(view.offersJourney, `${record.id} is ${view.standing} and offers a journey`).toBe(
        false,
      );
      expect(view.instead, `${record.id} says nothing in place of a way to go`).not.toBeNull();
      if (view.standing === 'planned') {
        planned += 1;
        expect(record.reachedBy, `${record.id} is planned and has a way to reach it`).toEqual([]);
      }
    }
    expect(planned, 'the seed world has places still to build').toBeGreaterThan(0);
  });

  it('every open place that offers a journey has a way to make it', () => {
    let offered = 0;
    for (const record of registry.records) {
      const view = standingOf(record, DESTINATION_LOCKS, RESIDENT);
      if (!view.offersJourney) continue;
      offered += 1;
      expect(view.standing).toBe('open');
      expect(record.reachedBy.length).toBeGreaterThan(0);
      expect(view.instead).toBeNull();
    }
    expect(offered).toBeGreaterThan(5);
  });

  it('reads the three things the registry knows as three different words', () => {
    const lampside = registry.records.find((r) => r.name === 'Lampside');
    const neighbour = registry.records.find((r) => r.name === 'Flat 3A');
    const mend = registry.records.find((r) => r.name === 'The Mend');
    expect(lampside && standingOf(lampside, [], NOBODY).standing).toBe('planned');
    expect(mend && standingOf(mend, [], NOBODY).standing).toBe('open');
    if (neighbour !== undefined) expect(standingOf(neighbour, [], NOBODY).standing).toBe('built');
  });

  it('a locked place says how to open it, offers no journey, and opens when the need is met', () => {
    const mend = registry.records.find((r) => r.name === 'The Mend');
    if (mend === undefined) throw new Error('the Mend has left the registry');
    const lock: DestinationLock = {
      place: mend.place,
      need: { kind: 'paper', paper: 'health-card' },
      how: 'Get a health card at the front desk.',
    };
    const shut = standingOf(mend, [lock], RESIDENT);
    expect(shut.standing).toBe('locked');
    expect(shut.offersJourney).toBe(false);
    expect(shut.how).toBe(lock.how);
    const open = standingOf(mend, [lock], { papers: ['health-card'], day: 1 });
    expect(open.standing).toBe('open');
    expect(open.how).toBeNull();
    expect(open.offersJourney).toBe(true);
  });

  it('a lock on a district locks what stands inside it, and a day opens it', () => {
    const mend = registry.records.find((r) => r.name === 'The Mend');
    if (mend === undefined || mend.district === null) throw new Error('the Mend is in no district');
    const lock: DestinationLock = {
      place: mend.district,
      need: { kind: 'day', day: 3 },
      how: 'Opens on day three.',
    };
    expect(lockOn(mend.place, [lock], { papers: [], day: 2 })).toBe(lock);
    expect(lockIsMet(lock, { papers: [], day: 3 })).toBe(true);
    expect(standingOf(mend, [lock], { papers: [], day: 3 }).standing).toBe('open');
  });

  it('a lock never opens a place that is not built', () => {
    const lampside = registry.records.find((r) => r.name === 'Lampside');
    if (lampside === undefined) throw new Error('Lampside has left the registry');
    const lock: DestinationLock = {
      place: lampside.place,
      need: { kind: 'day', day: 1 },
      how: 'Wait.',
    };
    const view = standingOf(lampside, [lock], RESIDENT);
    expect(view.standing).toBe('planned');
    expect(view.offersJourney).toBe(false);
  });

  it('counts every place once, in the legend’s order', () => {
    const counts = standingCounts(registry.records, DESTINATION_LOCKS, RESIDENT);
    expect(counts.map((c) => c.standing)).toEqual(STANDING_ORDER);
    expect(counts.reduce((sum, c) => sum + c.count, 0)).toBe(registry.records.length);
  });

  it('every real lock names a real place and says how in twelve words or fewer', () => {
    for (const lock of DESTINATION_LOCKS) {
      expect(registry.places.has(lock.place), lock.place).toBe(true);
      expect(lock.how.split(/\s+/).length).toBeLessThanOrEqual(12);
    }
    for (const copy of Object.values(STANDING_COPY)) {
      expect(copy.meaning.split(/\s+/).length).toBeLessThanOrEqual(12);
      expect((copy.instead ?? '').split(/\s+/).length).toBeLessThanOrEqual(12);
    }
  });
});
