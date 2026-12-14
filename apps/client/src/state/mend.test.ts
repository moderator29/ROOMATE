/**
 * Which purse pays the Mend (Lane 9 review, R-19).
 *
 * The HUD's coin pill shows the household jar; the Mend's bill shows the
 * player's own coins. They are two purses, so a bill must come out of the
 * one it was quoted against: the player's own coins (`useProfile`), never
 * the jar the flat shares (`household.balance`). Lane 5 labels the two.
 */
import { beforeEach, describe, expect, it } from 'vitest';
import { MEND, coins } from '@roomate/content';
import { createNeeds, simMinute } from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { useJar } from './jar.ts';
import { useMend } from './mend.ts';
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
