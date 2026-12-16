import { beforeEach, describe, expect, it } from 'vitest';
import {
  DISCOVERY_REWARD,
  HOME_UNIT,
  CORNER_SHOP,
  MARKET_BUILDING,
  SEED_DISTRICT,
  TOP_FLOOR,
  coins,
} from '@roomate/content';
import { useGameStore } from '../game/store.ts';
import { useDiscoveries } from '../state/discoveries.ts';
import { useJar } from '../state/jar.ts';
import { useProfile } from '../state/profile.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { useTravel } from './travelStore.ts';
import { playerPoint, recordOf } from './registry.ts';
import { waysTo, type Way, type WayKind } from './ways.ts';

const AT = { day: 2, minuteOfDay: 9 * 60 };

/** The way the map would offer from where the player is, of this kind. */
function wayTo(to: string, kind: WayKind): Way {
  const record = recordOf(to);
  if (record === null) throw new Error(`no record ${to}`);
  const place = usePlace.getState();
  const from = playerPoint(place.place, place.landing);
  const way = waysTo(
    record,
    from,
    AT.day * 1440 + AT.minuteOfDay,
    AT.minuteOfDay,
    useProfile.getState().coinsMinor,
    0,
  ).find((candidate) => candidate.kind === kind);
  if (way === undefined) throw new Error(`no ${kind} to ${to}`);
  return way;
}

/** Confirm a way, the way the Go panel does. */
function setOff(to: string, kind: WayKind): Way {
  const way = wayTo(to, kind);
  useTravel
    .getState()
    .departOn(
      { to, modeId: way.kind, coins: way.fareMinor, minutes: way.minutes, distanceM: way.metres },
      'test',
      AT,
      way.route,
    );
  return way;
}

/** Start every test at home, with a purse and a fresh journey state. */
function atHome(balanceMinor: number): void {
  useProfile.setState({ coinsMinor: balanceMinor });
  useJar.getState().reset();
  useDiscoveries.getState().reset();
  usePlace.setState({ place: HOME_UNIT, landing: { x: 2, z: 2.6, facing: 0 }, arrivals: 0 });
  useGameStore.getState().patch({ clock: { day: 2, minuteOfDay: 9 * 60 } });
  useTravel.setState({
    destination: null,
    journey: null,
    arrival: null,
    refusal: null,
    playbackSeconds: 0,
  });
}

describe('what a journey costs', () => {
  beforeEach(() => {
    atHome(coins(500));
  });

  it('prices walking at nothing and a taxi at the Flag fare', () => {
    const walk = wayTo(MARKET_BUILDING, 'walk');
    const taxi = wayTo(MARKET_BUILDING, 'taxi');
    expect(walk.fareMinor).toBe(0);
    expect(taxi.fareMinor).toBeGreaterThan(0);
    expect(taxi.available).toBe(true);
  });
});

describe('setting off', () => {
  beforeEach(() => {
    atHome(coins(500));
  });

  it('takes the fare, spends the minutes and arrives at the destination', () => {
    const cab = setOff(MARKET_BUILDING, 'taxi');

    expect(useProfile.getState().coinsMinor).toBe(coins(500) - cab.fareMinor);
    expect(useTravel.getState().journey?.phase).toBe('travelling');

    // A whole journey's worth of playback, and then some.
    useTravel.getState().tick(60);

    const arrival = useTravel.getState().arrival;
    expect(arrival?.name).toBe('Market hall');
    expect(arrival?.inside).toBe(true);
    expect(arrival?.coins).toBe(cab.fareMinor);
    // The market hall has an interior (CITY-131), so the cab sets down inside it.
    expect(usePlace.getState().place).toBe(MARKET_BUILDING);
    const clock = useGameStore.getState().clock;
    expect(clock.minuteOfDay).toBeCloseTo(9 * 60 + cab.minutes, 6);
  });

  it('sets down on the street outside a place with no interior', () => {
    setOff(CORNER_SHOP, 'taxi');
    useTravel.getState().tick(60);
    expect(useTravel.getState().arrival?.inside).toBe(false);
    expect(usePlace.getState().place).toBe(SEED_DISTRICT);
  });

  it('refuses a fare the purse cannot take, and charges nothing', () => {
    const taxi = wayTo(MARKET_BUILDING, 'taxi');
    atHome(coins(1));
    useTravel.getState().departOn(
      {
        to: MARKET_BUILDING,
        modeId: 'taxi',
        coins: taxi.fareMinor,
        minutes: taxi.minutes,
        distanceM: taxi.metres,
      },
      'test',
      AT,
      taxi.route,
    );
    expect(useTravel.getState().refusal).toBe('Not enough coins for that fare.');
    expect(useTravel.getState().journey).toBeNull();
    expect(useProfile.getState().coinsMinor).toBe(coins(1));
    expect(usePlace.getState().place).toBe(HOME_UNIT);
  });

  it('walks home for nothing, and lands inside the flat', () => {
    usePlace.setState({ place: SEED_DISTRICT });
    setOff(HOME_UNIT, 'walk');
    useTravel.getState().tick(60);
    expect(useTravel.getState().arrival?.inside).toBe(true);
    expect(usePlace.getState().place).toBe(HOME_UNIT);
    expect(useProfile.getState().coinsMinor).toBe(coins(500));
  });

  it('cancelling before departure costs nothing and clears the choice', () => {
    useTravel.getState().choose(MARKET_BUILDING);
    useTravel.getState().clearDestination();
    expect(useTravel.getState().destination).toBeNull();
    expect(useProfile.getState().coinsMinor).toBe(coins(500));
  });

  it('cannot be cancelled once it has left', () => {
    setOff(MARKET_BUILDING, 'walk');
    const spent = useTravel.getState().journey;
    useTravel.getState().clearDestination();
    expect(useTravel.getState().journey).toBe(spent);
  });

  it('refuses to travel to where the player already is', () => {
    useTravel.getState().choose(HOME_UNIT);
    expect(useTravel.getState().destination).toBeNull();
    expect(useTravel.getState().refusal).toBe('You are already here.');
  });

  it('will not start a second journey while one is running', () => {
    setOff(MARKET_BUILDING, 'walk');
    const running = useTravel.getState().journey;
    useTravel.getState().choose(TOP_FLOOR);
    expect(useTravel.getState().journey).toBe(running);
    expect(useTravel.getState().destination).toBe(MARKET_BUILDING);
  });
});

/**
 * Arriving somewhere new. The reward is settled where the journey ends, so
 * this is the only place that can prove the two are wired together — and
 * that the second journey to the same place pays nothing.
 */
describe('finding somewhere new', () => {
  beforeEach(() => {
    atHome(coins(500));
  });

  it('pays the first arrival, and puts the proof on the arrival card', () => {
    setOff(MARKET_BUILDING, 'walk');
    useTravel.getState().tick(60);
    const grant = useTravel.getState().arrival?.discovery;
    expect(grant).not.toBeNull();
    expect(grant?.amountMinor).toBe(DISCOVERY_REWARD.food);
    expect(grant?.placeId).toBe(MARKET_BUILDING);
    expect(useProfile.getState().coinsMinor).toBe(coins(500) + DISCOVERY_REWARD.food);
  });

  it('PAYS NOTHING THE SECOND TIME, AND SAYS NOTHING EITHER', () => {
    setOff(MARKET_BUILDING, 'walk');
    useTravel.getState().tick(60);
    useTravel.getState().acknowledge();
    const after = useProfile.getState().coinsMinor;

    usePlace.setState({ place: HOME_UNIT });
    setOff(MARKET_BUILDING, 'walk');
    useTravel.getState().tick(60);
    expect(useTravel.getState().arrival?.discovery).toBeNull();
    expect(useProfile.getState().coinsMinor).toBe(after);
  });
});
