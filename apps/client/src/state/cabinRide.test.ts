/**
 * The flight between the gate and the landing: a boarded pass rides in the
 * cabin in its own seat, once, and hands over to the trip when it lands.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AIRLINER_CABIN } from '@roomate/content';
import type { Ticket } from '@roomate/sim';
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

const RIDE_MS = AIRLINER_CABIN.ride.seconds * 1000;

beforeEach(() => {
  vi.useFakeTimers();
  useCabinRide.setState({ riding: null, phase: 'air', rode: null });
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

  it('flies once the cabin is on screen, then lands at the coast', () => {
    useCabinRide.getState().onTicket(pass(true));
    expect(useCabinRide.getState().riding?.code).toBe('GULL42');
    /* Loading takes as long as it takes: no landing before the first frame. */
    vi.advanceTimersByTime(RIDE_MS * 3);
    expect(useTrip.getState().beat).toBeNull();
    useCabinRide.getState().airborne();
    vi.advanceTimersByTime(RIDE_MS);
    expect(useCabinRide.getState().phase).toBe('landed');
    expect(useTrip.getState().beat).toBe('landing');
    vi.advanceTimersByTime(TRIP_BEAT_SECONDS * 1000);
    expect(useCabinRide.getState().riding).toBeNull();
    expect(useTrip.getState().away).toBe('gull-point');
  });

  it('skips to the landing, and never flies the same pass twice', () => {
    useCabinRide.getState().onTicket(pass(true));
    useCabinRide.getState().airborne();
    useCabinRide.getState().land();
    expect(useTrip.getState().beat).toBe('landing');
    vi.advanceTimersByTime(TRIP_BEAT_SECONDS * 1000);
    useCabinRide.getState().onTicket(pass(true));
    expect(useCabinRide.getState().riding).toBeNull();
  });
});
