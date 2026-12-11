import { beforeEach, describe, expect, it } from 'vitest';
import {
  DISCOVERY_REWARD,
  HOME_UNIT,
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
import { choicesFor } from './travelWorld.ts';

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

  it('prices walking at nothing and a cab at a real fare', () => {
    const choices = choicesFor(HOME_UNIT, MARKET_BUILDING, coins(500));
    const walk = choices.find((choice) => choice.option.mode.id === 'walk');
    const cab = choices.find((choice) => choice.option.mode.id === 'cab');
    if (cab === undefined) throw new Error('no cab');
    expect(walk?.option.coins).toBe(0);
    expect(cab.option.coins).toBeGreaterThan(0);
    expect(cab.offered).toBe(true);
    // Riding is quicker than walking; waiting for it is not. Across one
    // district that makes the cab a bad deal, and both numbers are shown.
    const riding = cab.option.minutes - cab.option.mode.waitMinutes;
    expect(riding).toBeLessThan(walk?.option.minutes ?? 0);
  });

  it('does not offer a cab across the landing', () => {
    const choices = choicesFor(HOME_UNIT, TOP_FLOOR, coins(500));
    const cab = choices.find((choice) => choice.option.mode.id === 'cab');
    expect(cab?.offered).toBe(false);
  });
});

describe('setting off', () => {
  beforeEach(() => {
    atHome(coins(500));
  });

  it('takes the fare, spends the minutes and arrives at the destination', () => {
    const cab = choicesFor(HOME_UNIT, MARKET_BUILDING, coins(500)).find(
      (choice) => choice.option.mode.id === 'cab',
    );
    if (cab === undefined) throw new Error('no cab');
    useTravel.getState().choose(MARKET_BUILDING);
    useTravel.getState().depart('cab');

    expect(useProfile.getState().coinsMinor).toBe(coins(500) - cab.option.coins);
    expect(useTravel.getState().journey?.phase).toBe('travelling');

    // A whole journey's worth of playback, and then some.
    useTravel.getState().tick(60);

    const arrival = useTravel.getState().arrival;
    expect(arrival?.name).toBe('Market hall');
    expect(arrival?.inside).toBe(false);
    expect(arrival?.coins).toBe(cab.option.coins);
    // The market hall has no interior yet, so the street outside it answers.
    expect(usePlace.getState().place).toBe(SEED_DISTRICT);
    const clock = useGameStore.getState().clock;
    expect(clock.minuteOfDay).toBeCloseTo(9 * 60 + cab.option.minutes, 6);
  });

  it('refuses a fare the purse cannot take, and charges nothing', () => {
    atHome(coins(1));
    useTravel.getState().choose(MARKET_BUILDING);
    useTravel.getState().depart('cab');
    expect(useTravel.getState().refusal).toBe('Not enough coins for that fare.');
    expect(useTravel.getState().journey).toBeNull();
    expect(useProfile.getState().coinsMinor).toBe(coins(1));
    expect(usePlace.getState().place).toBe(HOME_UNIT);
  });

  it('walks home for nothing, and lands inside the flat', () => {
    usePlace.setState({ place: SEED_DISTRICT });
    useTravel.getState().choose(HOME_UNIT);
    useTravel.getState().depart('walk');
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
    useTravel.getState().choose(MARKET_BUILDING);
    useTravel.getState().depart('walk');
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
    useTravel.getState().choose(MARKET_BUILDING);
    useTravel.getState().depart('walk');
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
    useTravel.getState().choose(MARKET_BUILDING);
    useTravel.getState().depart('walk');
    useTravel.getState().tick(60);
    const grant = useTravel.getState().arrival?.discovery;
    expect(grant).not.toBeNull();
    expect(grant?.amountMinor).toBe(DISCOVERY_REWARD.food);
    expect(grant?.placeId).toBe(MARKET_BUILDING);
    expect(useProfile.getState().coinsMinor).toBe(coins(500) + DISCOVERY_REWARD.food);
  });

  it('PAYS NOTHING THE SECOND TIME, AND SAYS NOTHING EITHER', () => {
    useTravel.getState().choose(MARKET_BUILDING);
    useTravel.getState().depart('walk');
    useTravel.getState().tick(60);
    useTravel.getState().acknowledge();
    const after = useProfile.getState().coinsMinor;

    usePlace.setState({ place: HOME_UNIT });
    useTravel.getState().choose(MARKET_BUILDING);
    useTravel.getState().depart('walk');
    useTravel.getState().tick(60);
    expect(useTravel.getState().arrival?.discovery).toBeNull();
    expect(useProfile.getState().coinsMinor).toBe(after);
  });
});
