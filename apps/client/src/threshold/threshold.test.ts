import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  AIRPORT,
  ENTRANCES,
  GROUND_FLOOR,
  HOME_BUILDING,
  HOME_FLOOR,
  HOME_UNIT,
  HOSPITAL,
  INTERIORS,
  PORTALS,
  SECOND_CITY,
  SEED_DISTRICT,
  THRESHOLD_PICTURE,
  THRESHOLDS,
  isHomePlace,
  thresholdOf,
  thresholdPicture,
  type Entrance,
  type ThresholdId,
} from '@roomate/content';

const PUBLIC = new URL('../../public', import.meta.url).pathname;
const IDS = Object.keys(THRESHOLDS) as ThresholdId[];

describe('the doors a wait stands behind', () => {
  it.each(IDS)('%s has both pictures, each under 120 KB', (id) => {
    for (const shape of ['tall', 'wide'] as const) {
      const file = PUBLIC + thresholdPicture(id, shape);
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeLessThan(120 * 1024);
    }
  });

  it.each(IDS)('%s shows its whole opening on a phone held upright', (id) => {
    const { x, y, width, height } = THRESHOLDS[id].opening;
    /* The narrowest phone played on is 360 by 780, and the picture fills its height. */
    const seen = 360 / 780 / THRESHOLD_PICTURE.ratio;
    expect(x).toBeGreaterThanOrEqual(0.5 - seen / 2);
    expect(x + width).toBeLessThanOrEqual(0.5 + seen / 2);
    /* And some ground before it to stand on. */
    expect(y + height).toBeLessThan(0.86);
  });

  it('knows home and the street, and says so when a place has none', () => {
    expect(thresholdOf(HOME_UNIT)).toBe('home');
    expect(thresholdOf(SEED_DISTRICT, GROUND_FLOOR)).toBe('street');
    expect(thresholdOf(AIRPORT)).toBe('airport');
    expect(thresholdOf(SECOND_CITY)).toBe('saltmere');
    /* Inside the Row's address, but a landing, not the street. */
    expect(thresholdOf(HOME_FLOOR)).not.toBe('market-row');
    expect(thresholdOf('nowhere/at/all')).toBe('shopfront');
  });

  it('never takes him to a home, or a room somebody sleeps in, by a door with another name on it', () => {
    /* A home that nobody has listed yet still has a bed in it. */
    const slept = Object.entries(INTERIORS)
      .filter(
        ([place, { objects }]) =>
          place !== HOSPITAL &&
          (isHomePlace(place) ||
            objects.some(({ kind }) => kind !== 'planter-bed' && /(^|-)bed$/.test(kind))),
      )
      .map(([place]) => place);
    const wrong = slept.filter((place) => {
      const door = thresholdOf(place);
      /* 3B keeps its own door: its plate, its mat, their shoes. It is nobody else's. */
      if (door === 'home') return place !== HOME_UNIT;
      const own = Object.entries<Entrance>(ENTRANCES).find(([id]) => id === door);
      /* Its own way in, or one with no name on it. Which may still borrow is in `entrances.test.ts`. */
      return own === undefined ? door !== 'front' && door !== 'hotel' : own[1].place !== place;
    });
    expect(wrong).toEqual([]);
    expect(slept.length).toBeGreaterThan(4);
    expect(thresholdOf(HOME_UNIT)).toBe('home');
  });

  it('shows Number 14 on the way to the street only when he comes out of Number 14', () => {
    for (const { from, to } of PORTALS) {
      if (to !== SEED_DISTRICT) continue;
      const own = from.startsWith(HOME_BUILDING);
      expect(thresholdOf(to, from), from).toBe(own ? 'street' : 'market-row');
    }
    expect(thresholdOf(SEED_DISTRICT, HOME_UNIT)).toBe('street');
    /* By Go, a cab, or a page loaded again on the street. */
    expect(thresholdOf(SEED_DISTRICT, HOSPITAL)).toBe('market-row');
    expect(thresholdOf(SEED_DISTRICT, AIRPORT)).toBe('market-row');
    expect(thresholdOf(SEED_DISTRICT)).toBe('market-row');
  });

  it('is asked for in index.html by the name the first screen uses', () => {
    const page = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
    expect(page).toContain("ask('/thresholds/home-' + shape + '.webp', 'image')");
  });
});
