import { describe, expect, it } from 'vitest';
import { SEED_PLACES } from '../city/places.js';
import { isPublicPlace, publicPlacesOf } from './multiplayer.js';

describe('which places open as shared rooms', () => {
  it('keeps every home private, like the flat, even when it is open', () => {
    const places = [
      { id: 'a/street/cafe', status: 'open', venue: { kind: 'shop' } },
      { id: 'a/street/no-7', status: 'open', venue: { kind: 'home' } },
    ];
    const portals = [{ from: 'a/street', to: 'a/street/no-7' }];
    const open = publicPlacesOf(places, portals);
    expect(open.has('a/street/cafe')).toBe(true);
    expect(open.has('a/street/no-7')).toBe(false);
  });

  it('never lists a home from the seed world as public', () => {
    for (const place of SEED_PLACES) {
      if (place.venue?.kind === 'home') expect(isPublicPlace(place.id)).toBe(false);
    }
  });
});
