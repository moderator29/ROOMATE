/**
 * The flight between the gate and the landing: a boarded pass rides in the
 * cabin in its own seat, once, and hands over to the trip when it lands.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AIRLINER_CABIN } from '@roomate/content';
import { flightRideBeats, flightRideSeconds, type Ticket } from '@roomate/sim';
import { cabinSeatOf, useCabinRide } from './cabinRide.ts';
import { TRIP_BEAT_SECONDS, useTrip } from './trip.ts';

function pass(boarded: boolean, seat = '12C', code = 'GULL42'): Ticket {
  return {
    code,
    flightId: 'riverside-saltmere-d1-0',
    label: 'RX 204',
    toName: 'Saltmere Coast',
    cabin: 'economy',
    seat,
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

/** Seat 12C: row 11, seat 2. */
const RIDE_S = flightRideSeconds(11, 2);

/** Draw the cabin for this many seconds, a frame at a time. */
function fly(seconds: number): void {
  for (let t = 0; t < seconds; t += 0.1) useCabinRide.getState().advance(0.1);
}

beforeEach(() => {
  vi.useFakeTimers();
  useCabinRide.setState({ riding: null, phase: 'air', rode: null, seconds: 0 });
  useTrip.setState({ away: null, beat: null, flown: null });
});

afterEach(() => {
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
});

describe('the cabin ride', () => {
  it('seats the pass: row 1 is the front row, A the left window, F the right', () => {
    expect(cabinSeatOf(pass(true, '1A'))).toEqual({ row: 0, seat: 0 });
    expect(cabinSeatOf(pass(true, '12C'))).toEqual({ row: 11, seat: 2 });
    expect(cabinSeatOf(pass(true, '25F'))).toEqual({ row: 24, seat: 5 });
    expect(AIRLINER_CABIN.rows).toBe(25);
  });

  it('waits for the pass to be boarded', () => {
    useCabinRide.getState().onTicket(pass(false));
    expect(useCabinRide.getState().riding).toBeNull();
  });

  it("flies on the cabin's frames, then lands at the coast once he is off the plane", () => {
    useCabinRide.getState().onTicket(pass(true));
    expect(useCabinRide.getState().riding?.code).toBe('GULL42');
    /* Loading takes as long as it takes: no landing before the frames are drawn. */
    vi.advanceTimersByTime(RIDE_S * 3000);
    expect(useTrip.getState().beat).toBeNull();
    fly(RIDE_S - 1);
    expect(useCabinRide.getState().phase).toBe('air');
    fly(1.2);
    expect(useCabinRide.getState().phase).toBe('landed');
    expect(useTrip.getState().beat).toBe('landing');
    vi.advanceTimersByTime(TRIP_BEAT_SECONDS * 1000);
    expect(useCabinRide.getState().riding).toBeNull();
    expect(useTrip.getState().away).toBe('gull-point');
  });

  it('skips to the touchdown, then off the plane, and never flies the same pass twice', () => {
    useCabinRide.getState().onTicket(pass(true));
    fly(1);
    useCabinRide.getState().skip();
    const touchdown = flightRideBeats(11, 2).touchdown;
    expect(useCabinRide.getState().seconds).toBeLessThan(touchdown);
    expect(useCabinRide.getState().seconds).toBeGreaterThan(touchdown - 1);
    expect(useTrip.getState().beat).toBeNull();
    fly(1);
    useCabinRide.getState().skip();
    expect(useTrip.getState().beat).toBe('landing');
    vi.advanceTimersByTime(TRIP_BEAT_SECONDS * 1000);
    useCabinRide.getState().onTicket(pass(true));
    expect(useCabinRide.getState().riding).toBeNull();
  });
});
