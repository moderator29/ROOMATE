/**
 * Paying at a counter feeds him.
 *
 * Every till that sells him something to eat, with the real flat running
 * behind it, solo and in a live room. The flat keeps his needs itself and
 * writes over the store, so each check runs the flat on for a while first:
 * a meal that only reached the store is gone by then.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  FLAT_3B,
  FORKYARD_COUNTERS,
  NIGHT_VENUES,
  brandById,
  coins,
  nourishmentOf,
  type MenuKind,
} from '@roomate/content';
import { createNeeds } from '@roomate/sim';
import type { OrderAtCounterIntent } from '@roomate/shared';
import { createLocalGame } from '../game/localGame.ts';
import { useGameStore } from '../game/store.ts';
import { ticketWire } from '../world/nightlife/tickets/ticketWire.ts';
import { useNightOut } from '../world/nightlife/tickets/nightOutStore.ts';
import { useCounterOrder } from './counterOrder.ts';
import { useProfile } from './profile.ts';

const NOON = { day: 2, minuteOfDay: 12 * 60 };
const HUNGRY = 20;

/* The flat's loop, stepped by hand. */
let frame: ((at: number) => void) | null = null;
let nowMs = 1000;
let stop: () => void = () => undefined;

function run(seconds: number): void {
  for (let t = 0; t < seconds; t += 0.05) {
    nowMs += 50;
    frame?.(nowMs);
  }
}

const hunger = (): number => useGameStore.getState().needs.hunger;

beforeEach(() => {
  frame = null;
  vi.stubGlobal('requestAnimationFrame', (step: (at: number) => void) => {
    frame = step;
    return 1;
  });
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  vi.stubGlobal('window', { location: { search: '' } });
  vi.stubGlobal('document', {
    hidden: false,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
  vi.spyOn(performance, 'now').mockImplementation(() => nowMs);
  useCounterOrder.setState({
    waiting: null,
    answer: null,
    receipts: [],
    unanswered: null,
    sender: null,
  });
  useNightOut.getState().reset();
  useProfile.setState({ coinsMinor: coins(5_000), name: 'Scrapper' });
  useGameStore.setState({ clock: NOON, needs: { ...createNeeds(), hunger: HUNGRY } });
  const game = createLocalGame({ spawn: { x: 2, z: 2.6 }, interior: FLAT_3B, seed: 'fed' });
  game.start();
  stop = () => {
    game.stop();
  };
  run(1);
});

afterEach(() => {
  stop();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** One line of each kind every food-court counter sells. */
const LINES = [...new Set(FORKYARD_COUNTERS.map((slot) => slot.brandId))].flatMap((brandId) => {
  const seen = new Set<MenuKind>();
  return (brandById(brandId)?.menu ?? []).flatMap((line) => {
    if (seen.has(line.kind)) return [];
    seen.add(line.kind);
    return [{ brandId, lineId: line.id, kind: line.kind, priceMinor: line.priceMinor }];
  });
});

describe('a food-court counter', () => {
  it('has something to check at every one of them', () => {
    expect(new Set(LINES.map((line) => line.brandId)).size).toBe(8);
  });

  it.each(LINES)('solo, feeds him $brandId $lineId once, and charges once', (line) => {
    const before = hunger();
    const { brandId, lineId } = line;
    const gives = nourishmentOf(brandById(brandId), lineId).hunger ?? 0;
    expect(gives).toBeGreaterThan(0);
    useCounterOrder.getState().place({ brandId, lineId, count: 1 }, NOON, 'press-1');
    expect(useCounterOrder.getState().answer).toMatchObject({ ok: true });
    run(2);
    const fed = hunger();
    expect(fed - before).toBeGreaterThan(gives - 1);

    useCounterOrder.getState().place({ brandId, lineId, count: 1 }, NOON, 'press-1');
    run(1);
    expect(hunger()).toBeLessThanOrEqual(fed);
    expect(useProfile.getState().coinsMinor).toBe(coins(5_000) - line.priceMinor);
  });

  it.each(LINES)('live, feeds him $brandId $lineId when the room says it is paid', (line) => {
    const before = hunger();
    const { brandId, lineId } = line;
    const sent: OrderAtCounterIntent[] = [];
    useCounterOrder.getState().setSender((intent) => sent.push(intent));
    const requestId = useCounterOrder.getState().place({ brandId, lineId, count: 1 }, NOON) ?? '';
    run(1);
    expect(hunger()).toBeLessThanOrEqual(before);

    const served = { ok: true, requestId, brandId, lineId, count: 1, paidMinor: 1 } as const;
    useCounterOrder.getState().settle(served);
    run(1);
    const fed = hunger();
    const gives = nourishmentOf(brandById(brandId), lineId).hunger ?? 0;
    expect(fed - before).toBeGreaterThan(gives - 1);

    /* The room says it twice: he has already eaten it. */
    useCounterOrder.getState().settle(served);
    run(1);
    expect(hunger()).toBeLessThanOrEqual(fed);
  });

  it('feeds him every one he pays for', () => {
    const before = hunger();
    const [line] = LINES;
    if (line === undefined) throw new Error('no counters');
    const { brandId, lineId } = line;
    useCounterOrder.getState().place({ brandId, lineId, count: 2 }, NOON);
    run(1);
    const one = nourishmentOf(brandById(brandId), lineId).hunger ?? 0;
    expect(hunger() - before).toBeGreaterThan(Math.min(100 - before, one * 2) - 1);
  });

  it('a refusal feeds nothing, solo or live', () => {
    const [line] = LINES;
    if (line === undefined) throw new Error('no counters');
    const { brandId, lineId } = line;
    const before = hunger();
    useProfile.setState({ coinsMinor: 0 });
    useCounterOrder.getState().place({ brandId, lineId, count: 1 }, NOON);
    expect(useCounterOrder.getState().answer).toMatchObject({ ok: false, code: 'short' });
    run(1);
    expect(hunger()).toBeLessThanOrEqual(before);

    useCounterOrder.getState().setSender(() => undefined);
    const requestId = useCounterOrder.getState().place({ brandId, lineId, count: 1 }, NOON) ?? '';
    useCounterOrder
      .getState()
      .settle({ ok: false, requestId, brandId, code: 'short', reason: 'No.', shortByMinor: 1 });
    run(1);
    expect(hunger()).toBeLessThanOrEqual(before);
  });
});

/** Everything to eat behind a night venue's bar. */
const PLATES = NIGHT_VENUES.flatMap((venue) =>
  venue.menu.flatMap((line) => {
    const gives = line.restores?.hunger ?? 0;
    return gives > 0 ? [{ venueId: venue.id, lineId: line.id, gives, hours: venue.hours }] : [];
  }),
);

describe('a night venue’s bar', () => {
  it('sells food at four of them or more', () => {
    expect(new Set(PLATES.map((plate) => plate.venueId)).size).toBeGreaterThanOrEqual(4);
  });

  it.each(PLATES)('solo, feeds him $lineId and the flat keeps it', (plate) => {
    const before = hunger();
    const { venueId, lineId, gives } = plate;
    const open = { day: 2, minuteOfDay: plate.hours.opens };
    useNightOut.getState().order(venueId, lineId, open, 'press-1');
    expect(useNightOut.getState().bar[venueId]).toMatchObject({ kind: 'served' });
    run(2);
    expect(hunger() - before).toBeGreaterThan(gives - 1);
  });

  it.each(PLATES)('live, feeds him $lineId once, when the room has served it', (plate) => {
    const before = hunger();
    const { venueId, lineId, gives } = plate;
    vi.spyOn(ticketWire, 'online').mockReturnValue(true);
    vi.spyOn(ticketWire, 'order').mockReturnValue(undefined);
    useNightOut.getState().order(venueId, lineId, NOON, 'press-1');
    const served = { requestId: 'press-1', venueId, lineId, paidMinor: 1, leftMinor: 1 };
    useNightOut.getState().receiveServed(served);
    run(1);
    const fed = hunger();
    expect(fed - before).toBeGreaterThan(gives - 1);
    useNightOut.getState().receiveServed(served);
    run(1);
    expect(hunger()).toBeLessThanOrEqual(fed);
  });
});

describe('with no flat running', () => {
  it('keeps what he ate for the next one to start from', () => {
    stop();
    const before = hunger();
    const [line] = LINES;
    if (line === undefined) throw new Error('no counters');
    const { brandId, lineId } = line;
    useCounterOrder.getState().place({ brandId, lineId, count: 1 }, NOON);
    expect(hunger()).toBeGreaterThan(before + 10);
  });
});
