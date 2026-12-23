import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  AIRPORT,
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
  THRESHOLD_VISITOR,
  thresholdPicture,
  visitorOn,
  visitorPicture,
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
    for (const visitor of THRESHOLDS[id].visitors) {
      const file = PUBLIC + visitorPicture(id, visitor);
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeLessThan(20 * 1024);
    }
  });

  it.each(IDS)('%s shows every joke it has within a week, its own among them', (id) => {
    const seen = new Set(Array.from({ length: 7 }, (_, day) => visitorOn(id, 20_000 + day)));
    expect(seen).toEqual(new Set([null, ...THRESHOLDS[id].visitors]));
  });

  it('keeps the changing patch clear of every opening, so no leaf can cut it', () => {
    for (const id of IDS) {
      const { y, height } = THRESHOLDS[id].opening;
      expect(THRESHOLD_VISITOR.y).toBeGreaterThanOrEqual(y + height);
    }
  });

  it.each(IDS)('%s shows its whole opening on a phone held upright', (id) => {
    const { x, y, width, height } = THRESHOLDS[id].opening;
    /* The narrowest phone played on is 360 by 780, and the picture fills its height. */
    const seen = 360 / 780 / THRESHOLD_PICTURE.ratio;
    expect(x).toBeGreaterThanOrEqual(0.5 - seen / 2);
    expect(x + width).toBeLessThanOrEqual(0.5 + seen / 2);
    /* And leaves the foot of the picture to the words. */
    expect(y + height).toBeLessThan(0.86);
  });

  it('knows home and the street, and says so when a place has none', () => {
    expect(thresholdOf(HOME_UNIT)).toBe('home');
    expect(thresholdOf(SEED_DISTRICT, GROUND_FLOOR)).toBe('street');
    expect(thresholdOf(AIRPORT)).toBe('airport');
    expect(thresholdOf(SECOND_CITY)).toBe('coast');
    /* Inside the Row's address, but a landing, not the street. */
    expect(thresholdOf(HOME_FLOOR)).toBe('hall');
    expect(thresholdOf('nowhere/at/all')).toBe('hall');
  });

  it('never waits for a home, or for a room somebody sleeps in, at the red doors', () => {
    const doors = Object.entries(INTERIORS).map(([place, { objects }]) => ({
      place,
      door: thresholdOf(place),
      /* A home that nobody has listed yet still has a bed in it. */
      slept: objects.some(({ kind }) => kind !== 'planter-bed' && /(^|-)bed$/.test(kind)),
    }));
    const wrong = doors.filter(
      ({ place, door, slept }) =>
        door === 'hall' && place !== HOSPITAL && (slept || isHomePlace(place)),
    );
    expect(wrong.map(({ place }) => place)).toEqual([]);
    expect(doors.filter(({ slept }) => slept).length).toBeGreaterThan(4);
    expect(doors.filter(({ door }) => door === 'front')).toHaveLength(5);
    expect(doors.filter(({ door }) => door === 'hotel')).toHaveLength(2);
    /* 3B keeps its own door: its plate, its mat, their shoes. */
    expect(thresholdOf(HOME_UNIT)).toBe('home');
  });

  it('shows Number 14 on the way to the street only when he comes out of Number 14', () => {
    for (const { from, to } of PORTALS) {
      if (to !== SEED_DISTRICT) continue;
      const own = from.startsWith(HOME_BUILDING);
      expect(thresholdOf(to, from), from).toBe(own ? 'street' : 'hall');
    }
    expect(thresholdOf(SEED_DISTRICT, HOME_UNIT)).toBe('street');
    /* By Go, a cab, or a page loaded again on the street. */
    expect(thresholdOf(SEED_DISTRICT, HOSPITAL)).toBe('hall');
    expect(thresholdOf(SEED_DISTRICT, AIRPORT)).toBe('hall');
    expect(thresholdOf(SEED_DISTRICT)).toBe('hall');
  });

  it('is asked for in index.html by the name the first screen uses', () => {
    const page = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
    expect(page).toContain("ask('/thresholds/home-' + shape + '.webp', 'image')");
  });
});
