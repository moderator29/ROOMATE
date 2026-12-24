/**
 * A ride, timed.
 *
 * The thing worth asserting is not that the arithmetic works: it is that
 * nobody waits. A car called at the kerb comes, and gets him there, in the
 * time every other journey takes: less than two seconds each, on the
 * founder's word of 23 December, and long enough to read one line.
 */

import { describe, expect, it } from 'vitest';
import { HOME_KERB, KERB_DESTINATIONS, TRAVEL_PLAYBACK } from '@roomate/content';
import { quoteFlag } from './fare.js';
import { advanceRide, hailRide, playbackSeconds, skipRide, waitPlaybackSeconds } from './ride.js';

const kerbs = [
  { id: HOME_KERB.id, x: HOME_KERB.x, z: HOME_KERB.z },
  ...KERB_DESTINATIONS.map((place) => ({ id: place.id, x: place.x, z: place.z })),
];

/** Every Flag ride the Row can actually sell, at nine in the morning. */
function everyRide() {
  const quotes = [];
  for (const from of kerbs) {
    for (const to of kerbs) {
      if (from.id >= to.id) continue;
      const metres = Math.hypot(to.x - from.x, to.z - from.z);
      const quote = quoteFlag(to.id, metres, 9 * 60);
      if (quote.ok) quotes.push(quote.quote);
    }
  }
  return quotes;
}

describe('watching a ride', () => {
  it('takes no longer than any other journey, the wait for the car and the ride alike', () => {
    const rides = everyRide();
    expect(rides.length).toBeGreaterThan(5);
    for (const quote of rides) {
      for (const seconds of [hailRide(quote).secondsLeft, playbackSeconds(quote)]) {
        expect(seconds, quote.destinationId).toBeGreaterThanOrEqual(TRAVEL_PLAYBACK.minRealSeconds);
        expect(seconds, quote.destinationId).toBeLessThanOrEqual(TRAVEL_PLAYBACK.maxRealSeconds);
      }
    }
  });

  it('still ends when its seconds are spent, and can still be skipped', () => {
    const quote = everyRide()[0];
    expect(quote).toBeDefined();
    if (quote === undefined) return;
    const waiting = hailRide(quote);
    const atKerb = advanceRide(waiting, waitPlaybackSeconds(quote));
    expect(atKerb.phase).toBe('boarding');
    const riding = { ...atKerb, phase: 'riding' as const, secondsLeft: playbackSeconds(quote) };
    expect(advanceRide(riding, playbackSeconds(quote) - 1).phase).toBe('riding');
    expect(advanceRide(riding, playbackSeconds(quote)).phase).toBe('arrived');
    expect(skipRide(riding).phase).toBe('arrived');
  });
});
