/**
 * The timetable: readable, in order, and honest about the last one.
 */

import { describe, expect, it } from 'vitest';
import { LOOP_ROUTE } from '@roomate/content';
import {
  clockAt,
  departuresFrom,
  legMetres,
  metresBetween,
  rideMinutes,
  routeRunsAt,
  stopIndexOf,
  stopsBetween,
} from './timetable.js';

describe('the route itself', () => {
  it('is a ring of kerbs, each a real distance from the next', () => {
    expect(LOOP_ROUTE.stops.length).toBeGreaterThan(4);
    for (let index = 0; index < LOOP_ROUTE.stops.length; index += 1) {
      expect(legMetres(LOOP_ROUTE, index)).toBeGreaterThan(5);
    }
    // Round the ring and back to where you started.
    expect(stopsBetween(LOOP_ROUTE, 2, 2)).toBe(0);
    expect(stopsBetween(LOOP_ROUTE, 6, 1)).toBe(2);
  });

  it('measures forwards round the ring, never backwards', () => {
    const forward = metresBetween(LOOP_ROUTE, 0, 2);
    const theLongWay = metresBetween(LOOP_ROUTE, 2, 0);
    expect(forward).toBeGreaterThan(0);
    expect(theLongWay).toBeGreaterThan(0);
    const wholeRing = LOOP_ROUTE.stops.reduce(
      (sum, _stop, index) => sum + legMetres(LOOP_ROUTE, index),
      0,
    );
    expect(Math.round(forward + theLongWay)).toBe(Math.round(wholeRing));
  });

  it('knows which kerb is which', () => {
    expect(stopIndexOf(LOOP_ROUTE, 'block-gate')).toBe(0);
    expect(stopIndexOf(LOOP_ROUTE, 'nowhere-at-all')).toBe(-1);
  });
});

describe('a ride on the Loop', () => {
  it('takes longer the further round you go, and never under a minute', () => {
    const short = rideMinutes(LOOP_ROUTE, 0, 1);
    const long = rideMinutes(LOOP_ROUTE, 0, 4);
    expect(short).toBeGreaterThanOrEqual(1);
    expect(long).toBeGreaterThan(short);
    expect(rideMinutes(LOOP_ROUTE, 3, 3)).toBe(0);
  });
});

describe('the departures a player reads', () => {
  it('gives three, in order, from this minute onwards', () => {
    const next = departuresFrom(LOOP_ROUTE, 0, 9 * 60 + 7, 3);
    expect(next).toHaveLength(3);
    expect(next[0]?.inMinutes).toBeGreaterThanOrEqual(0);
    expect(next[1]?.inMinutes).toBeGreaterThan(next[0]?.inMinutes ?? 0);
    expect(next[2]?.inMinutes).toBeGreaterThan(next[1]?.inMinutes ?? 0);
    expect((next[1]?.inMinutes ?? 0) - (next[0]?.inMinutes ?? 0)).toBe(
      LOOP_ROUTE.headwayMinutes,
    );
  });

  it('is the same timetable every time it is asked', () => {
    const once = departuresFrom(LOOP_ROUTE, 3, 11 * 60, 3);
    const twice = departuresFrom(LOOP_ROUTE, 3, 11 * 60, 3);
    expect(twice).toEqual(once);
  });

  it('runs out at the end of service rather than promising one more', () => {
    expect(routeRunsAt(LOOP_ROUTE, 2 * 60)).toBe(false);
    expect(routeRunsAt(LOOP_ROUTE, 10 * 60)).toBe(true);
    expect(departuresFrom(LOOP_ROUTE, 0, 23 * 60 + 50, 3)).toHaveLength(0);
  });

  it('shows a clock a player can read, zero-padded', () => {
    expect(clockAt(6 * 60)).toBe('06:00');
    expect(clockAt(23 * 60 + 5)).toBe('23:05');
    expect(clockAt(1440 + 90)).toBe('01:30');
  });
});
