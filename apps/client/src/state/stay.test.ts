/**
 * A hotel stay through the one purse: the sim prices and rooms it, the Jar
 * spends it, and the key card exists only once the spend went through.
 */

import { beforeEach, describe, expect, it } from 'vitest';
import { THE_OVERNIGHT, coins } from '@roomate/content';
import { ledgerBalances, openWallet } from '@roomate/sim';
import { reconcile, useJar } from './jar.ts';
import { useProfile } from './profile.ts';
import { useStay } from './stay.ts';

const AT = { day: 3, minuteOfDay: 17 * 60 };
const NIGHT = THE_OVERNIGHT.rooms.find((room) => room.id === 'double')?.nightMinor ?? 0;

function purseOf(amountMinor: number): void {
  useProfile.setState({ name: 'Scrapper', handle: 'scrapper', coinsMinor: amountMinor });
  useJar.getState().reset();
  const opened = reconcile(openWallet('scrapper'), amountMinor, AT);
  useJar.setState({ wallet: opened, ledger: [...opened.ledger] });
}

beforeEach(() => {
  useStay.getState().reset();
});

describe('checking in through the Jar', () => {
  it('spends exactly the night through the Jar, then cuts the card', () => {
    purseOf(coins(500));
    const done = useStay.getState().checkIn('double', 1, AT, 'req-1');
    expect(done.ok).toBe(true);
    expect(useJar.getState().wallet.balanceMinor).toBe(coins(500) - NIGHT);
    expect(useProfile.getState().coinsMinor).toBe(coins(500) - NIGHT);
    expect(ledgerBalances(useJar.getState().wallet)).toBe(true);
    expect(useJar.getState().ledger.at(-1)?.amountMinor).toBe(NIGHT);
    expect(useStay.getState().opens('904', AT)).toBe(true);
  });

  it('grants no card and moves nothing when the purse is short', () => {
    purseOf(NIGHT - 100);
    const done = useStay.getState().checkIn('double', 1, AT, 'req-2');
    expect(done.ok).toBe(false);
    expect(useJar.getState().wallet.balanceMinor).toBe(NIGHT - 100);
    expect(useStay.getState().stays).toHaveLength(0);
    expect(useStay.getState().opens('904', AT)).toBe(false);
  });

  it('writes a purse the Jar has not seen into its Trail before spending', () => {
    useProfile.setState({ name: 'Scrapper', handle: 'scrapper', coinsMinor: coins(500) });
    useJar.getState().reset();
    const done = useStay.getState().checkIn('double', 1, AT, 'req-sync');
    expect(done.ok).toBe(true);
    expect(useJar.getState().wallet.balanceMinor).toBe(coins(500) - NIGHT);
    expect(ledgerBalances(useJar.getState().wallet)).toBe(true);
  });

  it('charges a double tap once', () => {
    purseOf(coins(500));
    useStay.getState().checkIn('double', 1, AT, 'req-3');
    const again = useStay.getState().checkIn('double', 1, AT, 'req-3');
    expect(again.ok).toBe(true);
    expect(useJar.getState().wallet.balanceMinor).toBe(coins(500) - NIGHT);
  });

  it('pours at the bar through the Jar too', () => {
    purseOf(coins(100));
    const item = THE_OVERNIGHT.bar[0];
    if (item === undefined) throw new Error('no menu');
    const done = useStay.getState().order(item.id, { day: 3, minuteOfDay: 20 * 60 }, 'bar-1');
    expect(done.ok).toBe(true);
    expect(useJar.getState().wallet.balanceMinor).toBe(coins(100) - item.priceMinor);
  });
});
