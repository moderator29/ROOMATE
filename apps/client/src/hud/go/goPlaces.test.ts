import { describe, expect, it } from 'vitest';
import { SEED_DISTRICT, SQUARE_PLACE } from '@roomate/content';
import { WORLD } from '../../world/place/arrive.ts';
import { goPlaces } from './goPlaces.ts';

const FLAT = [...WORLD.nodes.values()].find((node) => node.venue?.kind === 'home')?.id ?? '';
const RICH = 1_000_000;

describe('goPlaces', () => {
  it('offers the street, the square and open buildings from home, and not home', () => {
    const ids = goPlaces(FLAT, RICH).map((place) => place.id);
    expect(FLAT).not.toBe('');
    expect(ids).not.toContain(FLAT);
    expect(ids).toContain(SEED_DISTRICT);
    expect(ids).toContain(SQUARE_PLACE);
    expect(ids.length).toBeGreaterThan(3);
  });

  it('puts home first once you are out', () => {
    expect(goPlaces(SEED_DISTRICT, RICH)[0]?.id).toBe(FLAT);
  });

  it('never offers a shut or listed place, a room or a floor', () => {
    for (const place of goPlaces(SEED_DISTRICT, RICH)) {
      const node = [...WORLD.nodes.values()].find((candidate) => candidate.id === place.id);
      expect(node?.status).toBe('open');
      expect(['district', 'block', 'building', 'unit']).toContain(node?.kind);
    }
  });

  it('prices every row with a way that runs', () => {
    for (const place of goPlaces(FLAT, RICH)) expect(place.way.offered).toBe(true);
  });
});
