import { describe, expect, it } from 'vitest';
import { FLAT_3B, INSULATION } from '@roomate/content';
import {
  chargeElectricity,
  clearUsage,
  comfortBand,
  createHomeState,
  feltC,
  homeBill,
  setDevice,
  stepHome,
  type HomeState,
} from './devices.js';

const flat = (): HomeState => createHomeState(FLAT_3B, INSULATION['flat-3b'] ?? 0.5);

function withRoomAt(home: HomeState, room: string, tempC: number): HomeState {
  return { ...home, climate: home.climate.map((r) => (r.room === room ? { ...r, tempC } : r)) };
}

function set(home: HomeState, id: string, setting: number, targetC?: number): HomeState {
  const result = setDevice(home, id, setting, targetC);
  if (!result.ok) throw new Error(result.reason);
  return result.home;
}

/** Runs the home a minute at a time, the way the game's clock does. */
function run(home: HomeState, outsideC: number, minutes: number): HomeState {
  let next = home;
  for (let i = 0; i < minutes; i += 1) next = stepHome(next, outsideC, 1);
  return next;
}

describe('the devices in Flat 3B', () => {
  it('finds the fans, the TV socket and the three ACs the flat now has, all off', () => {
    const home = flat();
    expect(home.devices.map((d) => [d.objectId, d.kind, d.setting])).toEqual([
      ['fan-living', 'ceiling-fan', 0],
      ['socket-tv', 'tv', 0],
      ['fan-standing', 'standing-fan', 0],
      ['aircon-living', 'ac-split', 0],
      ['aircon-bedroom-a', 'ac-split', 0],
      ['aircon-bedroom-b', 'ac-split', 0],
    ]);
  });

  it('refuses a setting that does not exist, a degree out of range, and a stranger', () => {
    const home = flat();
    expect(setDevice(home, 'fan-living', 4)).toEqual({ ok: false, reason: 'no-such-setting' });
    expect(setDevice(home, 'aircon-bedroom-a', 1, 15)).toEqual({
      ok: false,
      reason: 'out-of-range',
    });
    expect(setDevice(home, 'aircon-bedroom-a', 1, 31)).toEqual({
      ok: false,
      reason: 'out-of-range',
    });
    expect(setDevice(home, 'fan-living', 1, 20)).toEqual({ ok: false, reason: 'out-of-range' });
    expect(setDevice(home, 'fridge', 1)).toEqual({ ok: false, reason: 'no-such-device' });
  });
});

describe('room comfort', () => {
  it('puts a 31 degree room with the fan at 3 in the warm band, not hot', () => {
    const home = set(withRoomAt(flat(), 'living', 31), 'fan-living', 3);
    expect(comfortBand(feltC(withRoomAt(flat(), 'living', 31), 'living', 0))).toBe('hot');
    expect(comfortBand(feltC(home, 'living', 0))).toBe('warm');
  });

  it('brings a 31 degree room to 22 within one sim hour with the AC, and holds it', () => {
    let home = set(withRoomAt(flat(), 'bedroom-a', 31), 'aircon-bedroom-a', 1, 22);
    home = run(home, 31, 60);
    expect(home.climate.find((r) => r.room === 'bedroom-a')?.tempC).toBeCloseTo(22, 5);
    home = run(home, 31, 180);
    expect(home.climate.find((r) => r.room === 'bedroom-a')?.tempC).toBeCloseTo(22, 5);
    expect(comfortBand(feltC(home, 'bedroom-a', 1))).toBe('just-right');
  });

  it('drifts towards outside with no devices, slower when insulation is higher', () => {
    const leaky = run({ ...withRoomAt(flat(), 'living', 20), insulation: 0.1 }, 32, 120);
    const snug = run({ ...withRoomAt(flat(), 'living', 20), insulation: 0.8 }, 32, 120);
    const at = (h: HomeState): number => h.climate.find((r) => r.room === 'living')?.tempC ?? 0;
    expect(at(leaky)).toBeGreaterThan(at(snug));
    expect(at(snug)).toBeGreaterThan(20);
    expect(at(leaky)).toBeLessThan(32);
  });
});

describe('the electricity bill', () => {
  it('bills a week of fourteen AC hours exactly, itemised, and starts again from zero', () => {
    let home = set(flat(), 'aircon-bedroom-a', 1, 22);
    home = run(home, 30, 14 * 60);
    home = set(home, 'aircon-bedroom-a', 0);
    home = run(home, 30, 60);
    const bill = homeBill(home, FLAT_3B);
    // 1400 W for 14 hours is 19.6 kWh, at one Coin a kWh.
    expect(bill.lines).toEqual([
      { objectId: 'aircon-bedroom-a', name: 'AC, Bedroom A', hours: 14, minor: 1960 },
    ]);
    expect(bill.totalMinor).toBe(1960);
    expect(homeBill(clearUsage(home), FLAT_3B).totalMinor).toBe(0);
  });

  it('charges a fan almost nothing next to the AC', () => {
    const home = run(set(set(flat(), 'fan-living', 3), 'aircon-bedroom-a', 1), 30, 600);
    const lines = homeBill(home, FLAT_3B).lines;
    const fan = lines.find((l) => l.objectId === 'fan-living')?.minor ?? 0;
    const ac = lines.find((l) => l.objectId === 'aircon-bedroom-a')?.minor ?? 0;
    expect(fan * 20).toBeLessThan(ac);
  });
});

describe('paying for the electricity', () => {
  const household = {
    balance: 5000,
    cleanliness: 80,
    rentPaidThroughDay: 0,
    choresDone: 0,
    lateFeesMinor: 0,
    rentMinor: 120_000,
  };

  it('takes the bill once out of a jar that covers it, and clears the meter', () => {
    const home = run(set(flat(), 'aircon-bedroom-a', 1), 30, 60);
    const charge = chargeElectricity(household, home, FLAT_3B);
    expect(charge.paid).toBe(true);
    expect(charge.household.balance).toBe(5000 - 140);
    const again = chargeElectricity(charge.household, charge.home, FLAT_3B);
    expect(again.household.balance).toBe(5000 - 140);
  });

  it('leaves a short jar alone and keeps the meter running', () => {
    const home = run(set(flat(), 'aircon-bedroom-a', 1), 30, 60);
    const charge = chargeElectricity({ ...household, balance: 100 }, home, FLAT_3B);
    expect(charge.paid).toBe(false);
    expect(charge.household.balance).toBe(100);
    expect(homeBill(charge.home, FLAT_3B).totalMinor).toBe(140);
  });
});
