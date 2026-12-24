/**
 * A car called at the kerb costs what a taxi begun in Go costs: the minutes
 * it shows, the wait and the way, once, on the clock and in his needs.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HOME_KERB, HOME_UNIT, KERB_DESTINATIONS, coins, destinationById } from '@roomate/content';
import {
  createHousehold,
  createNeeds,
  journeyMinutes,
  passTime,
  type FareQuote,
} from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { useProfile } from '../state/profile.ts';
import { offersFor } from '../screens/transit/rides.ts';
import { useKerb } from '../screens/transit/useKerb.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { onTheWay } from './onTheWay.ts';
import { playerPoint, recordOf } from './registry.ts';
import { startJourney } from './startJourney.ts';
import { useTravel } from './travelStore.ts';
import { waysTo } from './ways.ts';

const HOME = playerPoint(HOME_UNIT, null);

const FROM = 600;
const START = { clock: { day: 2, minuteOfDay: FROM }, needs: createNeeds() };
const day = () => ({ ...START, household: createHousehold() });
const gone = (): number => {
  const { clock } = useGameStore.getState();
  return (clock.day - START.clock.day) * 1440 + clock.minuteOfDay - FROM;
};

/** Every place a Flag goes to from home, with the quote he is shown. */
const FLAGS = KERB_DESTINATIONS.flatMap(({ id }) => {
  const quote = offersFor(HOME_KERB.id, id, FROM).find(({ service }) => service === 'flag')?.quote;
  return quote === undefined || quote === null ? [] : [[id, quote] as const];
});

function getIn(id: string, quote: FareQuote): void {
  const kerb = useKerb.getState();
  kerb.choose(id);
  kerb.offer(quote, useProfile.getState().coinsMinor);
  kerb.agree();
  while (useKerb.getState().ride?.phase === 'waiting') useKerb.getState().tick(0.1);
  expect(useKerb.getState().board('test', START.clock).ok).toBe(true);
}

const watched = (): void => {
  for (let k = 0; k < 40; k += 1) useKerb.getState().tick(0.1);
};

beforeEach(() => {
  vi.stubGlobal('window', { setTimeout: () => 0, clearTimeout: () => undefined });
  useGameStore.setState(day());
  useProfile.setState({ coinsMinor: coins(5000) });
  usePlace.setState({ place: HOME_UNIT, crossing: null, placing: false });
  useTravel.setState({ journey: null, arrival: null, destination: null, ahead: false });
  useKerb.getState().reset();
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('a Flag from the kerb, beside the taxi in Go to the same place', () => {
  it('goes somewhere', () => {
    expect(FLAGS.length).toBeGreaterThan(2);
  });

  it.each(FLAGS)('to %s each costs the minutes it shows, and no more', (id, quote) => {
    const shown = journeyMinutes(quote);
    getIn(id, quote);
    watched();
    expect(useKerb.getState().ride?.phase).toBe('arrived');
    expect(gone()).toBeCloseTo(shown, 5);
    const lived = passTime(day(), shown, 1).day.needs;
    expect(useGameStore.getState().needs.hunger).toBeCloseTo(lived.hunger, 5);
    expect(lived.hunger).not.toBeCloseTo(START.needs.hunger, 5);

    useGameStore.setState(day());
    const record = recordOf(destinationById(id)?.placeId ?? '');
    if (record === null) throw new Error(`no record for ${id}`);
    const taxi = waysTo(record, HOME, 2 * 1440 + FROM, FROM, coins(5000)).find(
      ({ kind }) => kind === 'taxi',
    );
    if (taxi === undefined) throw new Error(`no taxi to ${id}`);
    expect(startJourney(record, taxi, START.clock)).toBe(true);
    useTravel.getState().settle();
    expect(gone()).toBeCloseTo(taxi.minutes, 5);
  });

  const [ride] = FLAGS;
  if (ride === undefined) throw new Error('no Flag goes anywhere');

  it('costs the same skipped, and nothing twice', () => {
    getIn(...ride);
    useKerb.getState().skip();
    useKerb.getState().skip();
    watched();
    useKerb.getState().land();
    expect(gone()).toBeCloseTo(journeyMinutes(ride[1]), 5);
  });

  it('holds the clock from the moment it is agreed until he is there, and no longer', () => {
    expect(onTheWay()).toBe(false);
    getIn(...ride);
    expect(onTheWay()).toBe(true);
    expect(gone()).toBe(0);
    watched();
    expect(onTheWay()).toBe(false);
  });

  it('never leaves the clock standing when he closes the screen', () => {
    const kerb = useKerb.getState();
    kerb.choose(ride[0]);
    kerb.offer(ride[1], coins(5000));
    kerb.agree();
    expect(onTheWay()).toBe(true);
    kerb.leave();
    /* The car had not come: it costs him nothing. */
    expect(onTheWay()).toBe(false);
    expect(gone()).toBe(0);

    /* Paid and on the way: it gets him there, for what it cost. */
    getIn(...ride);
    kerb.leave();
    expect(onTheWay()).toBe(false);
    expect(useKerb.getState().atId).toBe(ride[0]);
    expect(gone()).toBeCloseTo(journeyMinutes(ride[1]), 5);
  });
});
