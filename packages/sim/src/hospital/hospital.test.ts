import { describe, expect, it } from 'vitest';
import { LIFE, MEDICINES, MEND, coins, medicineById } from '@roomate/content';
import { createRng } from '../core/rng.js';
import { createNeeds, hudMeters } from '../needs/needs.js';
import {
  admit,
  bedLapsed,
  stayBillTotal,
  takeBed,
  prescribe,
  rebaseStay,
  quoteStay,
  settleStay,
  simMinute,
  stayMinutesLeft,
  stayProgress,
  stayStage,
  treatmentGain,
  dischargeStay,
  leaveMend,
  openBill,
  type MendStay,
} from './care.js';
import { dispense, pharmacyOpen, takenToday } from './pharmacy.js';
import { hasCollapsed, wakeAtMend } from './collapse.js';

const RUN_DOWN = createNeeds({ energy: 20, hygiene: 24, hunger: 50, social: 50, sanity: 50 });
const WELL = createNeeds({ energy: 95, hygiene: 95 });
const NOON = { day: 3, minuteOfDay: 12 * 60 };
const RNG = createRng(42);

describe('the desk', () => {
  it('quotes the quick way at its desk fee plus the medicine, and calls you inside its window', () => {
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
    const medicine = prescribe(RUN_DOWN);
    expect(stayBillTotal(done.stay.bill)).toBe(coins(140) + medicine.priceMinor);
    expect(done.stay.medicineId).toBe(medicine.id);
    const wait = done.stay.calledAt - simMinute(NOON);
    expect(wait).toBeGreaterThanOrEqual(MEND.tiers[0].waitMinutes.min);
    expect(wait).toBeLessThanOrEqual(MEND.tiers[0].waitMinutes.max);
    expect(done.stay.bedAt).toBeNull();
    expect(done.stay.paid).toBe(false);
  });

  it('lets anybody on the free list, coins or none, without the medicine they cannot pay for', () => {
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
    expect(stayBillTotal(done.stay.bill)).toBe(0);
    expect(done.stay.medicineId).toBeNull();
    const wait = done.stay.calledAt - simMinute(NOON);
    expect(wait).toBeGreaterThanOrEqual(MEND.tiers[1].waitMinutes.min);
    expect(wait).toBeLessThanOrEqual(MEND.tiers[1].waitMinutes.max);
  });

  it('puts the medicine on a free-list bill when the purse can cover it', () => {
    const priced = quoteStay('wait-your-turn', RUN_DOWN, coins(500));
    expect(priced?.medicineId).toBe(prescribe(RUN_DOWN).id);
    expect(priced?.totalMinor).toBe(prescribe(RUN_DOWN).priceMinor);
  });

  it('prescribes off the shelf for whatever need is lowest', () => {
    for (const id of Object.values(MEND.prescription)) {
      expect(medicineById(id), id).toBeDefined();
    }
    expect(prescribe(RUN_DOWN).id).toBe(MEND.prescription.energy);
  });

  it('rolls the same wait from the same seed, and a different one after', () => {
    const input = {
      tierId: 'wait-your-turn',
      now: NOON,
      needs: RUN_DOWN,
      purseMinor: 0,
      rng: RNG,
      current: null,
    };
    const a = admit(input);
    const b = admit(input);
    expect(a).toEqual(b);
    if (!a.ok) return;
    expect(a.rng).not.toEqual(RNG);
  });

  it('refuses in order: unknown tier, already in, well enough, short', () => {
    const base = { now: NOON, needs: RUN_DOWN, purseMinor: coins(500), rng: RNG, current: null };
    expect(admit({ ...base, tierId: 'vip' })).toEqual({ ok: false, reason: 'unknown-tier' });
    const first = admit({ ...base, tierId: 'seen-now' });
    if (!first.ok) throw new Error('should admit');
    expect(admit({ ...base, tierId: 'seen-now', current: first.stay })).toEqual({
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

  it('admits again once the last stay is paid', () => {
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
    const again = {
      tierId: 'seen-now',
      now: later,
      needs: RUN_DOWN,
      purseMinor: coins(500),
      rng: first.rng,
    };
    expect(admit({ ...again, current: first.stay }).ok).toBe(false);
    expect(admit({ ...again, current: { ...first.stay, paid: true } }).ok).toBe(true);
  });
});

describe('a stay, over sim time', () => {
  it('keeps the clock in whole minutes, so a saved stay reads back as written', () => {
    expect(simMinute({ day: 2, minuteOfDay: 844.9999999999989 })).toBe(1440 + 844);
  });

  const medicine = MEDICINES[0];
  const stay: MendStay = {
    tier: 'seen-now',
    queuedAt: 1000,
    calledAt: 1010,
    bedAt: null,
    medicineId: medicine?.id ?? null,
    bill: [
      { id: 'desk-fee', label: 'Desk', amountMinor: coins(140) },
      { id: 'bed', label: 'Bed', amountMinor: 0 },
      { id: 'medicine', label: 'Medicine', amountMinor: medicine?.priceMinor ?? 0 },
    ],
    paid: false,
    treated: false,
  };

  it('keeps its place when the clock starts over', () => {
    const later = { ...stay, queuedAt: 3000, calledAt: 3006, bedAt: 3010 };
    const moved = rebaseStay(later, 840);
    expect(moved).toMatchObject({ queuedAt: 840, calledAt: 846, bedAt: 850 });
    expect(rebaseStay(later, 3001)).toBeNull();
    expect(rebaseStay({ ...later, paid: true }, 840)).toBeNull();
  });

  it('waits, is called, lies down, is treated and is discharged', () => {
    expect(stayStage(stay, 1000)).toBe('waiting');
    expect(stayMinutesLeft(stay, 1004)).toBe(6);
    expect(stayProgress(stay, 1005)).toBeCloseTo(0.5, 6);
    expect(stayStage(stay, 1010)).toBe('called');
    expect(takeBed(stay, 1005)).toEqual({ ok: false, reason: 'not-called' });
    const lying = takeBed(stay, 1012);
    if (!lying.ok) throw new Error('should lie down');
    expect(stayStage(lying.stay, 1013)).toBe('treating');
    expect(stayMinutesLeft(lying.stay, 1012)).toBe(MEND.treatment.minutes);
    expect(stayStage(lying.stay, 1012 + MEND.treatment.minutes)).toBe('discharged');
  });

  it('gives the bed to the next name if you never come, and keeps the bill', () => {
    expect(bedLapsed(stay, 1010 + MEND.treatment.holdBedMinutes - 1)).toBeNull();
    const lapsed = bedLapsed(stay, 1010 + MEND.treatment.holdBedMinutes);
    expect(lapsed).not.toBeNull();
    expect(lapsed?.bill).toEqual(stay.bill);
    expect(stayStage(lapsed ?? stay, 1010 + MEND.treatment.holdBedMinutes)).toBe('waiting');
  });

  it('does nothing for anybody on the bench, and exactly the whole treatment in the bed', () => {
    expect(treatmentGain(stay, 1000, 1100)).toEqual({});
    const lying = { ...stay, bedAt: 1012 };
    const whole = treatmentGain(lying, 900, 5000);
    expect(whole.energy).toBeCloseTo(MEND.treatment.gain.energy ?? 0, 6);
    let energy = 0;
    for (let at = 1000; at < 1100; at += 7) energy += treatmentGain(lying, at, at + 7).energy ?? 0;
    expect(energy).toBeCloseTo(whole.energy ?? 0, 6);
  });

  it('puts a run-down raccoon back above the line the desk sends people home at', () => {
    const lying = { ...stay, bedAt: 1012 };
    const gain = treatmentGain(lying, 1012, 1012 + MEND.treatment.minutes);
    const after = createNeeds({
      ...RUN_DOWN,
      energy: RUN_DOWN.energy + (gain.energy ?? 0),
      hygiene: RUN_DOWN.hygiene + (gain.hygiene ?? 0),
    });
    expect(hudMeters(after).health - hudMeters(RUN_DOWN).health).toBeGreaterThan(30);
  });

  it('settles the exact bill once discharged, and only then', () => {
    const lying = { ...stay, bedAt: 1012 };
    const done = 1012 + MEND.treatment.minutes;
    expect(settleStay(lying, done - 1, coins(500))).toEqual({ ok: false, reason: 'not-called' });
    const paid = settleStay(lying, done, coins(500));
    if (!paid.ok) throw new Error('should settle');
    expect(paid.chargeMinor).toBe(stayBillTotal(stay.bill));
    expect(paid.coveredMinor).toBe(0);
    expect(paid.medicine?.id).toBe(stay.medicineId);
    expect(settleStay(paid.stay, done, coins(500))).toEqual({ ok: false, reason: 'nothing-owed' });
  });

  it('splits a bill bigger than the purse the way the carried-in bill is split', () => {
    const lying = { ...stay, bedAt: 1012 };
    const paid = settleStay(lying, 1012 + MEND.treatment.minutes, coins(50));
    if (!paid.ok) throw new Error('should settle');
    expect(paid.chargeMinor + paid.coveredMinor).toBe(stayBillTotal(stay.bill));
    expect(paid.chargeMinor).toBeLessThanOrEqual(coins(50));
  });

  it('lets him out with the bill open, and holds him only in the bed', () => {
    expect(leaveMend(null, 1000)).toBe('free');
    expect(leaveMend(stay, 1000)).toBe('gives-up-place');
    const lying = { ...stay, bedAt: 1012 };
    expect(leaveMend(lying, 1013)).toBe('in-bed');
    expect(leaveMend(lying, 1012 + MEND.treatment.minutes)).toBe('bill-open');
    expect(leaveMend({ ...lying, paid: true }, 1012 + MEND.treatment.minutes)).toBe('free');
    const free = { ...lying, bill: [{ id: 'bed' as const, label: 'Bed', amountMinor: 0 }] };
    expect(leaveMend(free, 1012 + MEND.treatment.minutes)).toBe('free');
  });

  it('owes the same bill whatever the clock does after it is over', () => {
    const over = 1012 + MEND.treatment.minutes;
    const lying = { ...stay, bedAt: 1012 };
    const total = stayBillTotal(stay.bill);
    expect(openBill(lying, over - 1)).toBe(0);
    const done = dischargeStay(lying, over);
    if (done === null) throw new Error('should be discharged');
    expect(dischargeStay(done, over)).toBeNull();
    /* Days later, and a clock that started over after a reload. */
    for (const now of [over, over + 9 * 1440, 1013, 5]) {
      expect(openBill(done, now)).toBe(total);
      expect(rebaseStay(done, now)).toBeNull();
      expect(treatmentGain(done, now, now + 60)).toEqual({});
    }
    const paid = settleStay(done, 5, coins(500));
    if (!paid.ok) throw new Error('should settle');
    expect(openBill(paid.stay, 5)).toBe(0);
  });

  it('will not take his name again until the last bill is paid, and says so', () => {
    const asked = {
      tierId: 'seen-now',
      now: { day: 4, minuteOfDay: 0 },
      needs: RUN_DOWN,
      purseMinor: coins(500),
      rng: RNG,
    };
    expect(admit({ ...asked, current: { ...stay, bedAt: 1012 } })).toEqual({
      ok: false,
      reason: 'bill-open',
    });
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
