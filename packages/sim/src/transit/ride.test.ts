/**
 * A ride, timed.
 *
 * The thing worth asserting is not that the arithmetic works — it is that a
 * player can see the ride happen. Every Flag ride in Market Row is one sim
 * minute, because the two furthest kerbs in it are 151 m apart, so the ride
 * is always the floor and the floor is the whole experience.
 */

import { describe, expect, it } from 'vitest';
import { HOME_KERB, KERB_DESTINATIONS, RIDE_PLAYBACK } from '@roomate/content';
import { quoteFlag } from './fare.js';
import { advanceRide, hailRide, playbackSeconds, skipRide } from './ride.js';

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
  it('is long enough to see a vehicle cross the card', () => {
    const rides = everyRide();
    expect(rides.length).toBeGreaterThan(5);
    for (const quote of rides) {
      expect(playbackSeconds(quote), `${quote.destinationId} is over too fast`).toBeGreaterThan(4);
    }
  });

  it('keeps the ride floor above the floor on a wait', () => {
    expect(RIDE_PLAYBACK.minRideSeconds).toBeGreaterThan(RIDE_PLAYBACK.minRealSeconds);
  });

  it('still ends when its seconds are spent, and can still be skipped', () => {
    const quote = everyRide()[0];
    expect(quote).toBeDefined();
    if (quote === undefined) return;
    const waiting = hailRide(quote);
    const atKerb = advanceRide(waiting, quote.waitSeconds);
    expect(atKerb.phase).toBe('boarding');
    const riding = { ...atKerb, phase: 'riding' as const, secondsLeft: playbackSeconds(quote) };
    expect(advanceRide(riding, playbackSeconds(quote) - 1).phase).toBe('riding');
    expect(advanceRide(riding, playbackSeconds(quote)).phase).toBe('arrived');
    expect(skipRide(riding).phase).toBe('arrived');
  });
});
