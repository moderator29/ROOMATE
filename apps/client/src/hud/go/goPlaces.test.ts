import { describe, expect, it } from 'vitest';
import { SEED_DISTRICT, SQUARE_PLACE, coins } from '@roomate/content';
import { REGISTRY, playerPoint } from '../../map/registry.ts';
import { WORLD } from '../../world/place/arrive.ts';
import { goPlaces, type GoFrom } from './goPlaces.ts';

const FLAT = [...WORLD.nodes.values()].find((node) => node.venue?.kind === 'home')?.id ?? '';
const RICH = 1_000_000;

function from(place: string, balanceMinor = RICH): GoFrom {
  return {
    place,
    point: playerPoint(place, null),
    minute: 1440 + 600,
    minuteOfDay: 600,
    balanceMinor,
  };
}

describe('goPlaces', () => {
  it('offers the street, the square and open buildings from home, and not home', () => {
    const ids = goPlaces(from(FLAT)).map((place) => place.id);
    expect(FLAT).not.toBe('');
    expect(ids).not.toContain(FLAT);
    expect(ids).toContain(SEED_DISTRICT);
    expect(ids).toContain(SQUARE_PLACE);
    expect(ids.length).toBeGreaterThan(3);
  });

  it('puts home first once you are out', () => {
    expect(goPlaces(from(SEED_DISTRICT))[0]?.id).toBe(FLAT);
  });

  it('offers only open registry destinations', () => {
    for (const place of goPlaces(from(SEED_DISTRICT))) {
      expect(REGISTRY.byId.get(place.id)?.stage).toBe('open');
    }
  });

  it('prices every row with a way that runs, and walks for free with no money', () => {
    for (const place of goPlaces(from(FLAT, coins(0)))) {
      expect(place.way.available).toBe(true);
      expect(place.way.fareMinor).toBe(0);
    }
  });
});
