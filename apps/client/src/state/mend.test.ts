/**
 * Which purse pays the Mend (Lane 9 review, R-19).
 *
 * The HUD's coin pill shows the household jar; the Mend's bill shows the
 * player's own coins. They are two purses, so a bill must come out of the
 * one it was quoted against: the player's own coins (`useProfile`), never
 * the jar the flat shares (`household.balance`). Lane 5 labels the two.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { MEND, MEND_COPY, coins } from '@roomate/content';
import { createNeeds, openBill, simMinute } from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { useJar } from './jar.ts';
import { parseMend, useMend } from './mend.ts';
import { useProfile } from './profile.ts';

const RUN_DOWN = createNeeds({ energy: 20, hygiene: 24, hunger: 50, social: 50, sanity: 50 });
const NOON = { day: 3, minuteOfDay: 12 * 60 };
const OWN = coins(1300);
const JAR = coins(250);

beforeEach(() => {
  useMend.setState({ stay: null });
  useJar.getState().reset();
  useProfile.setState({ coinsMinor: OWN });
  useGameStore.setState((s) => ({ household: { ...s.household, balance: JAR } }));
});

describe('paying the Mend', () => {
  it('debits the player’s own coins by exactly the bill, and leaves the household jar alone', () => {
    expect(useMend.getState().join('seen-now', NOON, RUN_DOWN).ok).toBe(true);
    const stay = useMend.getState().stay;
    if (stay === null) throw new Error('should be on the list');
    expect(useMend.getState().lieDown(stay.calledAt).ok).toBe(true);

    const discharged = stay.calledAt + MEND.treatment.minutes;
    const at = { day: Math.floor(discharged / 1440) + 1, minuteOfDay: discharged % 1440 };
    expect(simMinute(at)).toBe(discharged);
    const paid = useMend.getState().pay(discharged, at);

    if (!('paidMinor' in paid)) throw new Error(`should be paid: ${paid.line}`);
    expect(paid.paidMinor).toBeGreaterThan(0);
    expect(useProfile.getState().coinsMinor).toBe(OWN - paid.paidMinor);
    expect(useGameStore.getState().household.balance).toBe(JAR);
    expect(useMend.getState().stay?.paid).toBe(true);

    /* Through the Jar: the bill is the Trail's last line. */
    const last = useJar.getState().ledger.at(-1);
    expect(last?.kind).toBe('spend');
    expect(last?.amountMinor).toBe(paid.paidMinor);
    expect(last?.balanceAfter).toBe(OWN - paid.paidMinor);
  });

  it('quotes against the player’s own coins: an empty jar does not turn him away', () => {
    useGameStore.setState((s) => ({ household: { ...s.household, balance: 0 } }));
    expect(useMend.getState().join('seen-now', NOON, RUN_DOWN).ok).toBe(true);
  });

  it('and a full jar does not pay for him when his own coins are short', () => {
    useMend.setState({ stay: null });
    useProfile.setState({ coinsMinor: 0 });
    useGameStore.setState((s) => ({ household: { ...s.household, balance: coins(5000) } }));
    expect(useMend.getState().join('seen-now', NOON, RUN_DOWN).ok).toBe(false);
  });
});

describe('a bill left open', () => {
  /** Seen, treated and discharged: what he owes, and the minute it is. */
  function treated(): { readonly over: number; readonly total: number } {
    expect(useMend.getState().join('seen-now', NOON, RUN_DOWN).ok).toBe(true);
    const called = useMend.getState().stay?.calledAt ?? 0;
    expect(useMend.getState().lieDown(called).ok).toBe(true);
    const over = called + MEND.treatment.minutes;
    return { over, total: openBill(useMend.getState().stay, over) };
  }
  const clockAt = (minute: number): { day: number; minuteOfDay: number } => ({
    day: Math.floor(minute / 1440) + 1,
    minuteOfDay: minute % 1440,
  });

  it('goes out of the door with him, still owed, and says where it waits', () => {
    const { over, total } = treated();
    expect(total).toBeGreaterThan(0);
    expect(useMend.getState().leave(over)).toEqual({ ok: true, line: MEND_COPY.billWaits });
    expect(openBill(useMend.getState().stay, over + 5000)).toBe(total);
    /* Out by the door twice changes nothing either. */
    expect(useMend.getState().leave(over + 5000).ok).toBe(true);
    expect(openBill(useMend.getState().stay, over + 5000)).toBe(total);
  });

  it('is still owed when Go took him out, which asks no door', () => {
    const { over, total } = treated();
    useMend.getState().tick(over);
    expect(openBill(useMend.getState().stay, over + 3 * 1440)).toBe(total);
    /* The flat's clock starts over after a reload, before the hour he lay down. */
    useMend.getState().tick(600);
    expect(openBill(useMend.getState().stay, 600)).toBe(total);
  });

  it('comes back from a save as it was, and an older save still reads', () => {
    const { over, total } = treated();
    useMend.getState().leave(over);
    const { stay, rng } = useMend.getState();
    const saved: unknown = JSON.parse(JSON.stringify({ stay, rng }));
    expect(openBill(parseMend(saved).stay, 5)).toBe(total);
    const older = { stay: { ...stay, treated: undefined }, rng };
    expect(openBill(parseMend(JSON.parse(JSON.stringify(older))).stay, over)).toBe(total);
  });

  it('is paid once, never twice, and the flat covers what a short purse cannot', () => {
    const { over, total } = treated();
    useMend.getState().leave(over);
    useProfile.setState({ coinsMinor: coins(20) });
    const paid = useMend.getState().pay(over, clockAt(over));
    expect(paid).toMatchObject({ ok: true, paidMinor: coins(20), coveredMinor: total - coins(20) });
    expect(useProfile.getState().coinsMinor).toBe(0);
    useProfile.setState({ coinsMinor: OWN });
    expect(useMend.getState().pay(over, clockAt(over)).ok).toBe(false);
    expect(useProfile.getState().coinsMinor).toBe(OWN);
    expect(openBill(useMend.getState().stay, over)).toBe(0);
  });

  it('holds him only in the bed, and the door says why', () => {
    const { over } = treated();
    expect(useMend.getState().leave(over - 1)).toEqual({ ok: false, line: MEND_COPY.inBedDoor });
  });
});
