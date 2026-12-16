/**
 * The holiday hook: a boarded flight to the coast lands once, at the Gull
 * Point halt, and the flight home puts him back on his own street.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COAST_ARRIVAL, SECOND_CITY, SEED_DISTRICT } from '@roomate/content';
import type { Ticket } from '@roomate/sim';
import { usePlace } from '../world/place/placeStore.ts';
import { HOME_DOORSTEP, TRIP_BEAT_SECONDS, ticketDestination, useTrip } from './trip.ts';

function pass(flightId: string, boarded: boolean, code = 'GULL42'): Ticket {
  return {
    code,
    flightId,
    label: 'RX 204',
    toName: 'Saltmere Coast',
    cabin: 'economy',
    seat: '12C',
    gate: '1',
    group: 2,
    departsAt: 900,
    boardsAt: 865,
    holdBag: false,
    lines: [],
    paidMinor: 0,
    cleared: true,
    bagDropped: false,
    boarded,
  };
}

const TO_COAST = 'riverside-saltmere-d1-0';
const BEAT_MS = TRIP_BEAT_SECONDS * 1000;

beforeEach(() => {
  vi.useFakeTimers();
  useTrip.setState({ away: null, beat: null, flown: null });
});

afterEach(() => {
  vi.useRealTimers();
});

describe('the trip to the coast', () => {
  it('reads where a pass lands from its flight', () => {
    expect(ticketDestination(pass(TO_COAST, true))).toBe('saltmere-coast');
    expect(ticketDestination(pass('saltmere-riverside-d1-0', true))).toBe('riverside-intl');
    expect(ticketDestination(pass('nowhere-d1-0', true))).toBeNull();
  });

  it('waits for the pass to be boarded', () => {
    useTrip.getState().onLanded(pass(TO_COAST, false));
    expect(useTrip.getState().beat).toBeNull();
  });

  it('lands a boarded flight once, on the halt at Gull Point', () => {
    useTrip.getState().onLanded(pass(TO_COAST, true));
    expect(useTrip.getState().beat).toBe('landing');
    useTrip.getState().onLanded(pass(TO_COAST, true));
    vi.advanceTimersByTime(BEAT_MS);
    expect(useTrip.getState()).toMatchObject({ away: 'gull-point', beat: null });
    expect(usePlace.getState().place).toBe(SECOND_CITY);
    expect(usePlace.getState().landing).toEqual(COAST_ARRIVAL);
    const arrivals = usePlace.getState().arrivals;
    useTrip.getState().onLanded(pass(TO_COAST, true));
    vi.advanceTimersByTime(BEAT_MS);
    expect(usePlace.getState().arrivals).toBe(arrivals);
  });

  it('flies home to the doorstep of Number 14', () => {
    useTrip.getState().onLanded(pass(TO_COAST, true, 'HOMEAA'));
    vi.advanceTimersByTime(BEAT_MS);
    useTrip.getState().flyHome();
    expect(useTrip.getState().beat).toBe('home');
    vi.advanceTimersByTime(BEAT_MS);
    expect(useTrip.getState()).toMatchObject({ away: null, beat: null, sunburnt: true });
    expect(usePlace.getState().place).toBe(SEED_DISTRICT);
    expect(usePlace.getState().landing).toEqual(HOME_DOORSTEP);
  });

  it('does not fly home from home', () => {
    useTrip.getState().flyHome();
    expect(useTrip.getState().beat).toBeNull();
  });
});
