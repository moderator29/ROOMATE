import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  coins,
  ENTRANCES,
  HOME_UNIT,
  SEED_DISTRICT,
  SEED_PLACES,
  thresholdOf,
  thresholdPicture,
  type Entrance,
  type ThresholdId,
} from '@roomate/content';
import { sceneFor } from '../game/sceneFor.ts';
import { goPlaces } from '../hud/go/goPlaces.ts';
import { playerPoint } from '../map/registry.ts';

const PUBLIC = new URL('../../public', import.meta.url).pathname;

/** Everywhere Go offers, asked from home and from the street so that neither hides itself. */
const offered = [HOME_UNIT, SEED_DISTRICT].flatMap((place) =>
  goPlaces({
    place,
    point: playerPoint(place, null),
    minute: 1440 + 600,
    minuteOfDay: 600,
    balanceMinor: coins(1_000_000),
    hunger: 90,
  }).map(({ id }) => id),
);

/** Every place he can come into: whatever is drawn, and whatever Go takes him to. */
const ENTERED = [
  ...new Set([
    ...SEED_PLACES.map(({ id }) => id).filter((id) => sceneFor(id) !== null),
    ...offered,
  ]),
].sort();

/** The one with no name on it, for a place nobody has drawn yet. None he can enter may stand behind it. */
const NAMELESS: ThresholdId = 'shopfront';

describe('every place has its own way in', () => {
  it('knows the places', () => {
    expect(ENTERED.length).toBeGreaterThanOrEqual(36);
    expect(ENTERED).toContain(HOME_UNIT);
  });

  it('gives each its own, and nobody the nameless one', () => {
    const doors = ENTERED.map((place) => thresholdOf(place));
    const shared = ENTERED.filter((_, at) => {
      const door = doors[at];
      return door === NAMELESS || doors.filter((other) => other === door).length !== 1;
    });
    expect(shared).toEqual([]);
  });

  it('has no two alike, whatever their files are called', () => {
    for (const shape of ['tall', 'wide'] as const) {
      const prints = [...new Set(ENTERED.map((place) => thresholdOf(place)))].map((door) =>
        createHash('sha1')
          .update(readFileSync(PUBLIC + thresholdPicture(door, shape)))
          .digest('hex'),
      );
      expect(new Set(prints).size).toBe(prints.length);
    }
  });

  it('leads only to places that are there, one way in each', () => {
    const led = Object.values<Entrance>(ENTRANCES).flatMap(({ place }) => place ?? []);
    expect(led.filter((place) => !ENTERED.includes(place))).toEqual([]);
    expect(new Set(led).size).toBe(led.length);
  });
});
