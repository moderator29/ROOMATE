import { describe, expect, it } from 'vitest';
import { INTERIORS } from '@roomate/content';
import { stopsOf } from './straightSteer.testkit.js';

/**
 * Pieces that still stop him dead between two doors, by home. This list may
 * only shrink: a home that is not in it has none, and a piece that no longer
 * stops anybody must be taken out.
 */
const STILL_STOPS: Readonly<Record<string, readonly string[]>> = {
  'flat-3b': [
    'chair-3',
    'island',
    'plant-corner',
    'sofa',
    'stool-island-1',
    'stool-island-2',
    'table',
  ],
  'keyhole-lettings': ['keyhole-chair-4', 'keyhole-desk'],
  'landlord-home': [
    'landlord-armchair',
    'landlord-coffee-table',
    'landlord-home-chair-19',
    'landlord-sofa',
    'landlord-table',
  ],
  'larkhill-duplex-upper': ['plant-corridor'],
  'overnight-roof': ['overnight-sign-cabins'],
  'tern-house-12a': ['coffee-table', 'side-table-sofa', 'sofa'],
};

describe('steering straight from any door to the next is never stopped dead', () => {
  it.each(Object.values(INTERIORS).map((home) => [home.id, home] as const))('%s', (id, home) => {
    const stops = stopsOf(home);
    const pieces = new Set(stops.flatMap(({ against }) => against).filter((by) => by !== 'wall'));
    expect([...pieces].sort(), JSON.stringify(stops)).toEqual(STILL_STOPS[id] ?? []);
    const byWall = stops.filter(({ against }) => against.every((by) => by === 'wall'));
    expect(byWall, 'stopped by a wall alone').toEqual([]);
  });
});
