import { describe, expect, it } from 'vitest';
import { LIFE, MEDICINES, MEND, coins } from '@roomate/content';
import { createRng } from '../core/rng.js';
import { createNeeds, hudMeters } from '../needs/needs.js';
import {
  admit,
  mendMinutesLeft,
  mendPhase,
  mendProgress,
  simMinute,
  treatmentGain,
  type MendVisit,
} from './care.js';
import { dispense, pharmacyOpen, takenToday } from './pharmacy.js';
import { hasCollapsed, wakeAtMend } from './collapse.js';

const RUN_DOWN = createNeeds({ energy: 20, hygiene: 24, hunger: 50, social: 50, sanity: 50 });
const WELL = createNeeds({ energy: 95, hygiene: 95 });
const NOON = { day: 3, minuteOfDay: 12 * 60 };
const RNG = createRng(42);

describe('the desk', () => {
  it('charges the quick way its listed price and seats you within its window', () => {
    const done = admit({
      tierId: 'seen-now',
      now: NOON,
      needs: RUN_DOWN,
      purseMinor: coins(500),
      rng: RNG,
      current: null,
    });
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(done.chargeMinor).toBe(coins(140));
    const wait = done.visit.seenAt - simMinute(NOON);
    expect(wait).toBeGreaterThanOrEqual(10);
    expect(wait).toBeLessThanOrEqual(20);
    expect(done.visit.doneAt - done.visit.seenAt).toBe(MEND.treatment.minutes);
  });

  it('lets anybody on the free list, coins or none, and makes them wait for it', () => {
    const done = admit({
      tierId: 'wait-your-turn',
      now: NOON,
      needs: RUN_DOWN,
      purseMinor: 0,
      rng: RNG,
      current: null,
    });
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(done.chargeMinor).toBe(0);
    const wait = done.visit.seenAt - simMinute(NOON);
    expect(wait).toBeGreaterThanOrEqual(60);
    expect(wait).toBeLessThanOrEqual(150);
  });

  it('rolls the same wait from the same seed, and a different one after', () => {
    const a = admit({
      tierId: 'wait-your-turn',
      now: NOON,
      needs: RUN_DOWN,
      purseMinor: 0,
      rng: RNG,
      current: null,
    });
    const b = admit({
      tierId: 'wait-your-turn',
      now: NOON,
      needs: RUN_DOWN,
      purseMinor: 0,
      rng: RNG,
      current: null,
    });
    expect(a).toEqual(b);
    if (!a.ok) return;
    expect(a.rng).not.toEqual(RNG);
  });

  it('refuses in order: unknown tier, already in, well enough, short', () => {
    const base = { now: NOON, needs: RUN_DOWN, purseMinor: coins(500), rng: RNG, current: null };
    expect(admit({ ...base, tierId: 'vip' })).toEqual({ ok: false, reason: 'unknown-tier' });
    const first = admit({ ...base, tierId: 'seen-now' });
    if (!first.ok) throw new Error('should admit');
    expect(admit({ ...base, tierId: 'seen-now', current: first.visit })).toEqual({
      ok: false,
      reason: 'already-in',
    });
    expect(admit({ ...base, tierId: 'seen-now', needs: WELL })).toEqual({
      ok: false,
      reason: 'well-enough',
    });
    expect(admit({ ...base, tierId: 'seen-now', purseMinor: coins(139) })).toEqual({
      ok: false,
      reason: 'short',
    });
  });

  it('admits again once the last visit is over', () => {
    const first = admit({
      tierId: 'seen-now',
      now: NOON,
      needs: RUN_DOWN,
      purseMinor: coins(500),
      rng: RNG,
      current: null,
    });
    if (!first.ok) throw new Error('should admit');
    const later = { day: 4, minuteOfDay: 0 };
    expect(
      admit({
        tierId: 'seen-now',
        now: later,
        needs: RUN_DOWN,
        purseMinor: coins(500),
        rng: first.rng,
        current: first.visit,
      }).ok,
    ).toBe(true);
  });
});

describe('a visit, over sim time', () => {
  const visit: MendVisit = {
    tier: 'seen-now',
    queuedAt: 1000,
    seenAt: 1015,
    doneAt: 1075,
    chargedMinor: coins(140),
  };

  it('waits, treats, and is done', () => {
    expect(mendPhase(visit, 1000)).toBe('waiting');
    expect(mendMinutesLeft(visit, 1005)).toBe(10);
    expect(mendPhase(visit, 1015)).toBe('treating');
    expect(mendMinutesLeft(visit, 1045)).toBe(30);
    expect(mendPhase(visit, 1075)).toBe('done');
    expect(mendMinutesLeft(visit, 2000)).toBe(0);
    expect(mendProgress(visit, 1000)).toBe(0);
    expect(mendProgress(visit, 1075)).toBe(1);
  });

  it('does nothing for anybody on the bench', () => {
    expect(treatmentGain(visit, 1000, 1015)).toEqual({});
  });

  it('gives exactly the treatment hour, however the ticks fall', () => {
    const whole = treatmentGain(visit, 900, 5000);
    expect(whole.energy).toBeCloseTo(MEND.treatment.gainPerHour.energy ?? 0, 6);
    let energy = 0;
    for (let at = 1000; at < 1100; at += 7) energy += treatmentGain(visit, at, at + 7).energy ?? 0;
    expect(energy).toBeCloseTo(whole.energy ?? 0, 6);
  });

  it('puts a run-down raccoon back above the line the desk sends people home at', () => {
    const gain = treatmentGain(visit, visit.seenAt, visit.doneAt);
    const after = createNeeds({
      ...RUN_DOWN,
      energy: RUN_DOWN.energy + (gain.energy ?? 0),
      hygiene: RUN_DOWN.hygiene + (gain.hygiene ?? 0),
    });
    expect(hudMeters(after).health - hudMeters(RUN_DOWN).health).toBeGreaterThan(30);
  });
});

describe('the pharmacy', () => {
  const purse = coins(300);

  it('keeps shop hours while the desk never shuts', () => {
    expect(pharmacyOpen(7 * 60 + 59)).toBe(false);
    expect(pharmacyOpen(8 * 60)).toBe(true);
    expect(pharmacyOpen(22 * 60)).toBe(false);
  });

  it('sells the fever sachet at the illness chapter’s remedy price', () => {
    const done = dispense('fever-sachet', NOON, purse, {});
    expect(done.ok).toBe(true);
    if (!done.ok) return;
    expect(done.medicine.priceMinor).toBe(LIFE.price.remedy);
    expect(takenToday(done.doses, 'fever-sachet', NOON.day)).toBe(true);
  });

  it('allows one dose of each a day, and another tomorrow', () => {
    const first = dispense('sleep-drops', NOON, purse, {});
    if (!first.ok) throw new Error('should sell');
    expect(dispense('sleep-drops', NOON, purse, first.doses)).toEqual({
      ok: false,
      reason: 'taken-today',
    });
    expect(dispense('calming-tea', NOON, purse, first.doses).ok).toBe(true);
    expect(
      dispense(
        'sleep-drops',
        { day: NOON.day + 1, minuteOfDay: NOON.minuteOfDay },
        purse,
        first.doses,
      ).ok,
    ).toBe(true);
  });

  it('refuses a shut counter, an unknown name and a short purse', () => {
    expect(dispense('fever-sachet', { day: 1, minuteOfDay: 3 * 60 }, purse, {})).toEqual({
      ok: false,
      reason: 'shut',
    });
    expect(dispense('moon-dust', NOON, purse, {})).toEqual({
      ok: false,
      reason: 'unknown-medicine',
    });
    expect(dispense('first-aid-case', NOON, coins(84), {})).toEqual({ ok: false, reason: 'short' });
  });

  it('prices every line as a whole, positive number of coins', () => {
    for (const medicine of MEDICINES) {
      expect(medicine.priceMinor).toBeGreaterThan(0);
      expect(Number.isInteger(medicine.priceMinor)).toBe(true);
    }
  });
});

describe('going down', () => {
  it('collapses at the line, never on the store’s blank opening reading', () => {
    expect(hasCollapsed(createNeeds({ energy: 3, hygiene: 4 }))).toBe(true);
    expect(hasCollapsed(createNeeds({ energy: 10, hygiene: 10 }))).toBe(false);
    expect(hasCollapsed({ hunger: 0, energy: 0, hygiene: 0, social: 0, sanity: 0 })).toBe(false);
  });

  it('wakes to the floor and bills the carried-in price in full when the purse can', () => {
    const down = createNeeds({ energy: 2, hygiene: 3, hunger: 60, sanity: 10 });
    const woke = wakeAtMend(down, coins(1000));
    expect(woke.needs.energy).toBe(MEND.collapse.wakeFloor.energy);
    expect(woke.needs.hunger).toBe(60);
    expect(woke.deltas.hunger).toBeUndefined();
    expect(woke.billMinor).toBe(LIFE.price.carried);
    expect(woke.bill).toEqual({ paidMinor: LIFE.price.carried, coveredMinor: 0, bondEach: 0 });
    expect(hasCollapsed(woke.needs)).toBe(false);
  });

  it('never loses a coin when the purse is short: the flat covers the rest', () => {
    const woke = wakeAtMend(createNeeds({ energy: 0, hygiene: 1 }), coins(200));
    expect(woke.bill.paidMinor + woke.bill.coveredMinor).toBe(woke.billMinor);
    expect(woke.bill.paidMinor).toBe(coins(200));
    expect(woke.bill.bondEach).toBeLessThan(0);
  });
});
