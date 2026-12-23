import { describe, expect, it } from 'vitest';
import { SEED_DISTRICT, SQUARE_PLACE, THE_GREEN, coins } from '@roomate/content';
import { REGISTRY, playerPoint } from '../../map/registry.ts';
import { WORLD } from '../../world/place/arrive.ts';
import { goPlaces, type GoFrom } from './goPlaces.ts';

const FLAT = [...WORLD.nodes.values()].find((node) => node.venue?.kind === 'home')?.id ?? '';
const RICH = 1_000_000;

function from(place: string, balanceMinor = RICH, hunger = 90): GoFrom {
  return {
    place,
    point: playerPoint(place, null),
    minute: 1440 + 600,
    minuteOfDay: 600,
    balanceMinor,
    hunger,
  };
}

describe('goPlaces', () => {
  it('offers the street, the square and open buildings from home, and not home', () => {
    const ids = goPlaces(from(FLAT)).map((place) => place.id);
    expect(FLAT).not.toBe('');
    expect(ids).not.toContain(FLAT);
    expect(ids).toContain(SEED_DISTRICT);
    expect(ids).toContain(SQUARE_PLACE);
    expect(ids).toContain(THE_GREEN);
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

  it("starts with what is free and near, and ends with other people's homes", () => {
    const places = goPlaces(from(FLAT));
    expect(places[0]?.way.fareMinor).toBe(0);
    expect(places.every((place) => place.why === null)).toBe(true);
    const firstHome = places.findIndex((place) => place.kind === 'home');
    expect(places.slice(firstHome).every((place) => place.kind === 'home')).toBe(true);
  });

  it('puts food first for the hungry and work next for the poor', () => {
    const [food, more, work] = goPlaces(from(FLAT, coins(40), 20));
    expect([food?.why, more?.why, work?.why]).toEqual(['food', 'food', 'work']);
    expect(food?.way.fareMinor).toBe(0);
  });
});
