/**
 * The fare rules, and the one that matters most: the quote is the price.
 *
 * A fare that says one number and charges another is the worst bug this lane
 * could ship, so it is tested three ways — a long trip, a short one, and the
 * same trip in an hour with a different factor — and each time the amount
 * the wallet loses is checked against the figure the player was shown.
 */

import { describe, expect, it } from 'vitest';
import { HAIL_FARE, LOOP_FARE, LOOP_ROUTE, coins } from '@roomate/content';
import { openWallet, type Wallet } from '../economy/wallet.js';
import {
  affordsQuote,
  fareBandAt,
  flagFareMinor,
  flagRuns,
  flagWaitSeconds,
  minutesFor,
  quoteFlag,
  quoteLoop,
  quoteWalk,
  withinWindow,
} from './fare.js';
import { boardRide, canTakeRide, hailRide } from './ride.js';
import { rideMinutes, waitMinutesAt } from './timetable.js';

const NOON = 12 * 60;
const AT = { day: 3, minuteOfDay: NOON };

/** The amount a wallet actually lost, by reading its own ledger. */
function paid(before: Wallet, after: Wallet): number {
  return before.balanceMinor - after.balanceMinor;
}

describe('a window that wraps midnight', () => {
  it('covers the hours on both sides of it', () => {
    expect(withinWindow(1320, 300, 1400)).toBe(true);
    expect(withinWindow(1320, 300, 60)).toBe(true);
    expect(withinWindow(1320, 300, 600)).toBe(false);
  });

  it('puts a Flag off the road in the small hours', () => {
    expect(flagRuns(NOON)).toBe(true);
    expect(flagRuns(4 * 60)).toBe(false);
  });
});

describe('the fare band', () => {
  it('names the rush hours and leaves the rest plain', () => {
    expect(fareBandAt(8 * 60).id).toBe('morning-rush');
    expect(fareBandAt(18 * 60).id).toBe('evening-rush');
    expect(fareBandAt(2 * 60).id).toBe('late');
    expect(fareBandAt(NOON).factorBp).toBe(10_000);
  });
});

describe('a Flag fare', () => {
  it('is whole Coins, never below the minimum, and grows with distance', () => {
    const near = flagFareMinor(60, NOON);
    const far = flagFareMinor(900, NOON);
    expect(near % 100).toBe(0);
    expect(far % 100).toBe(0);
    expect(near).toBeGreaterThanOrEqual(HAIL_FARE.minimumFare);
    expect(far).toBeGreaterThan(near);
  });

  it('costs more in the rush than at noon, for the same trip', () => {
    expect(flagFareMinor(600, 8 * 60)).toBeGreaterThan(flagFareMinor(600, NOON));
    expect(flagFareMinor(600, 2 * 60)).toBeGreaterThan(flagFareMinor(600, 8 * 60));
  });

  it('is refused for a trip short enough to walk, and at the wrong hour', () => {
    const near = quoteFlag('crate-steps', 20, NOON);
    expect(near.ok).toBe(false);
    if (!near.ok) expect(near.reason).toBe('near');

    const late = quoteFlag('crate-steps', 400, 3 * 60);
    expect(late.ok).toBe(false);
    if (!late.ok) expect(late.reason).toBe('hours');
  });

  it('waits an honest number of seconds, capped', () => {
    expect(flagWaitSeconds(0)).toBe(HAIL_FARE.waitSecondsBase);
    expect(flagWaitSeconds(10_000)).toBe(HAIL_FARE.waitSecondsMax);
  });
});

describe('the quote shown is the amount debited', () => {
  const cases = [
    { name: 'a long trip at noon', distanceM: 920, minute: NOON },
    { name: 'a short trip at noon', distanceM: 70, minute: NOON },
    { name: 'the same long trip in the rush', distanceM: 920, minute: 8 * 60 },
    { name: 'the same long trip late at night', distanceM: 920, minute: 23 * 60 + 30 },
  ] as const;

  for (const entry of cases) {
    it(entry.name, () => {
      const made = quoteFlag('hall-steps', entry.distanceM, entry.minute);
      expect(made.ok).toBe(true);
      if (!made.ok) return;
      const wallet = openWallet('player', coins(400));
      const boarded = boardRide(hailRide(made.quote), wallet, 'Flag', {
        day: 1,
        minuteOfDay: entry.minute,
      });
      expect(boarded.ok).toBe(true);
      if (!boarded.ok) return;
      expect(paid(wallet, boarded.wallet)).toBe(made.quote.fareMinor);
      expect(boarded.state.paidMinor).toBe(made.quote.fareMinor);
      const entryWritten = boarded.wallet.ledger.at(-1);
      expect(entryWritten?.amountMinor).toBe(made.quote.fareMinor);
    });
  }

  it('is the same figure twice over for the two rush hours', () => {
    const morning = quoteFlag('hall-steps', 500, 8 * 60);
    const evening = quoteFlag('hall-steps', 500, 18 * 60);
    expect(morning.ok && evening.ok).toBe(true);
    if (!morning.ok || !evening.ok) return;
    expect(morning.quote.fareMinor).not.toBe(evening.quote.fareMinor);
    for (const quote of [morning.quote, evening.quote]) {
      const wallet = openWallet('player', coins(400));
      const boarded = boardRide(hailRide(quote), wallet, 'Flag', AT);
      expect(boarded.ok).toBe(true);
      if (boarded.ok) expect(paid(wallet, boarded.wallet)).toBe(quote.fareMinor);
    }
  });
});

describe('the Loop fare', () => {
  it('is one flat fare whatever the distance, with no factor on it', () => {
    const near = quoteLoop('crate-steps', 120, LOOP_ROUTE, 6, 4);
    const far = quoteLoop('hall-steps', 900, LOOP_ROUTE, 6, 11);
    expect(near.ok && far.ok).toBe(true);
    if (!near.ok || !far.ok) return;
    expect(near.quote.fareMinor).toBe(LOOP_FARE.flatFare);
    expect(far.quote.fareMinor).toBe(LOOP_FARE.flatFare);
    expect(far.quote.factorBp).toBe(10_000);
  });

  it('is cheaper and slower than a Flag over the same ground', () => {
    const flag = quoteFlag('hall-steps', 800, NOON);
    const loopMinutes = rideMinutes(LOOP_ROUTE, 0, 4);
    expect(flag.ok).toBe(true);
    if (!flag.ok) return;
    expect(LOOP_FARE.flatFare).toBeLessThan(flag.quote.fareMinor);
    expect(loopMinutes).toBeGreaterThan(minutesFor(800, HAIL_FARE.speedKph));
  });

  it('charges exactly the flat fare on boarding', () => {
    const made = quoteLoop('hall-steps', 820, LOOP_ROUTE, 9, 11);
    expect(made.ok).toBe(true);
    if (!made.ok) return;
    const wallet = openWallet('player', coins(50));
    const boarded = boardRide(hailRide(made.quote), wallet, 'Loop', AT);
    expect(boarded.ok).toBe(true);
    if (boarded.ok) expect(paid(wallet, boarded.wallet)).toBe(LOOP_FARE.flatFare);
  });
});

describe('walking', () => {
  it('is free, always offered, and never refused', () => {
    const walk = quoteWalk('hall-steps', 820, 4.6);
    expect(walk.fareMinor).toBe(0);
    expect(canTakeRide(0, walk).ok).toBe(true);
    const wallet = openWallet('player', 0);
    const boarded = boardRide(hailRide(walk), wallet, 'Walk', AT);
    expect(boarded.ok).toBe(true);
    if (boarded.ok) {
      expect(boarded.wallet.ledger).toHaveLength(0);
      expect(boarded.state.paidMinor).toBe(0);
    }
  });

  it('takes longer than the ride it replaces', () => {
    const walk = quoteWalk('hall-steps', 820, 4.6);
    expect(walk.rideMinutes).toBeGreaterThan(minutesFor(820, HAIL_FARE.speedKph));
  });
});

describe('a refusal for want of coins', () => {
  it('is given before anything moves, and the balance is untouched', () => {
    const made = quoteFlag('hall-steps', 900, NOON);
    expect(made.ok).toBe(true);
    if (!made.ok) return;
    const wallet = openWallet('player', made.quote.fareMinor - 100);
    expect(affordsQuote(wallet.balanceMinor, made.quote)).toBe(false);
    const stopped = canTakeRide(wallet.balanceMinor, made.quote);
    expect(stopped.ok).toBe(false);
    if (!stopped.ok) expect(stopped.reason).toBe('short');
    const boarded = boardRide(hailRide(made.quote), wallet, 'Flag', AT);
    expect(boarded.ok).toBe(false);
    expect(wallet.balanceMinor).toBe(made.quote.fareMinor - 100);
    // The opening entry, and nothing taken out: no fare was written.
    expect(wallet.ledger.filter((line) => line.kind === 'spend')).toHaveLength(0);
  });
});

describe('the kerb wait', () => {
  it('is a real number of minutes until the next Loop, inside service hours', () => {
    const wait = waitMinutesAt(LOOP_ROUTE, 0, 8 * 60);
    expect(wait).not.toBeNull();
    if (wait !== null) {
      expect(wait).toBeGreaterThanOrEqual(0);
      expect(wait).toBeLessThanOrEqual(LOOP_ROUTE.headwayMinutes);
    }
  });
});
