import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { SECOND_CITY, SEED_DISTRICT } from '@roomate/content';
import type { Journey, Ticket } from '@roomate/sim';
import { useTravel } from '../../map/travelStore.ts';
import { useWorldLoad, worldReady } from '../../perf/worldLoad.ts';
import { comeBack } from '../../platform/comeBack.ts';
import { useCabinRide } from '../../state/cabinRide.ts';
import { useTrainRide } from '../../state/trainRide.ts';
import { TRIP_BEAT_SECONDS, useTrip } from '../../state/trip.ts';
import { tryAgain } from './placeCode.ts';
import { usePlace } from './placeStore.ts';

vi.mock('../../platform/comeBack.ts', () => ({ comeBack: vi.fn(), sentBackTo: () => null }));

const STEP = { x: 9, z: 4, facing: 1 };
const TRAIN = { fromName: 'Market Row', toName: 'Riverside', label: 'Metro' };
const PASS = {
  flightId: 'riverside-saltmere-d1-0',
  code: 'GULL42',
  toName: 'Saltmere Coast',
  seat: '12C',
  boarded: true,
} as Ticket;

/** The scene drawn now has come, and its door has opened. */
function open(): void {
  worldReady();
  usePlace.getState().settle();
}

/** Which scene his door is shut on, or null if no door is up. */
function door(): string | null {
  const { placing, aboard } = usePlace.getState();
  if (!placing) return null;
  expect(useWorldLoad.getState().stage).toBe('code');
  return aboard?.kind ?? 'place';
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.mocked(comeBack).mockClear();
  useTrainRide.getState().end();
  useCabinRide.setState({ riding: null, phase: 'air', rode: null, seconds: 0 });
  useTrip.setState({ away: null, beat: null, flown: null });
  usePlace.getState().placeAt(SEED_DISTRICT, STEP);
  open();
});
afterEach(() => {
  vi.useRealTimers();
});

it('has a door on to the train and another off it, even back where he started', () => {
  useTravel.setState({ journey: { phase: 'travelling' } as unknown as Journey });
  useTrainRide.getState().begin(TRAIN);
  expect(door()).toBe('train');
  open();
  expect(door()).toBeNull();
  useTravel.setState({ journey: null });
  expect(door()).toBe('place');
});

it('has a door on to the plane, one at the coast and one at home', () => {
  useCabinRide.getState().onTicket(PASS);
  expect(door()).toBe('cabin');
  open();
  useCabinRide.getState().land();
  vi.advanceTimersByTime(TRIP_BEAT_SECONDS * 1000);
  expect(door()).toBe('saltmere');
  open();
  useTrip.getState().flyHome();
  vi.advanceTimersByTime(TRIP_BEAT_SECONDS * 1000);
  expect(door()).toBe('place');
  expect(usePlace.getState().place).toBe(SEED_DISTRICT);
});

it('takes him where he paid to go when the plane itself never comes', () => {
  useCabinRide.getState().onTicket(PASS);
  tryAgain();
  vi.advanceTimersByTime(TRIP_BEAT_SECONDS * 1000);
  expect(usePlace.getState().place).toBe(SECOND_CITY);
  expect(door()).toBe('saltmere');
  expect(comeBack).not.toHaveBeenCalled();
  /* The coast is a place he can stand in: that one is asked for with a fresh page. */
  tryAgain();
  expect(comeBack).toHaveBeenCalledOnce();
});

it('turns back from the coast to where he was, and is no longer away', () => {
  usePlace.getState().placeAt(SECOND_CITY, STEP);
  useTrip.setState({ away: 'gull-point' });
  usePlace.getState().goBack();
  expect(useTrip.getState().away).toBeNull();
  expect(usePlace.getState()).toMatchObject({ place: SEED_DISTRICT, aboard: null, placing: true });
});
