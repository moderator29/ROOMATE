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

/**
 * Places whose own way in is still to be drawn: they borrow a picture of their
 * family with nobody's name on it. Take a line out as its picture lands.
 * Nothing may ever be added: a new place comes with its door.
 */
const STILL_TO_DRAW: readonly string[] = [
  'motor-row/keyturn-motors',
  'motor-row/short-lease-glasswharf',
  'plaza-block/forkyard',
  'plaza-block/glasswharf-plaza',
  'larkhill/fern-close',
  'fern-close/glasshouse',
  'number-4/f0',
  'number-4/f1',
  'fern-close/number-9',
  'number-14/f0',
  'number-14/f3',
  'number-14/f5',
  'block-b/market-hall',
  'block-c/late-shelf',
  'block-d/green-crate',
  'block-e/second-thread',
  'block-f/nail-and-bucket',
  'block-g/long-room',
  'block-h/short-lease',
  'block-i/the-mend',
  'the-overnight/f0',
  'the-overnight/f9',
  'f9/room-904',
  'the-overnight/roof',
  'market-row/fairlight-square',
  'fairlight-square/the-deep-end',
  'fairlight-square/the-long-night',
  'riverside/the-green',
  'block-a/tern-house',
  'tern-house/f12',
  'f12/12a',
  'tower-quay/keyhole-lettings',
];

/** What may be lent: no name on any of them. */
const BORROWED: readonly ThresholdId[] = ['front', 'hotel', 'outdoors', 'shopfront'];

const short = (place: string): string => place.split('/').slice(-2).join('/');

describe('every place has its own way in', () => {
  it('knows the places', () => {
    expect(ENTERED.length).toBeGreaterThanOrEqual(36);
    expect(ENTERED).toContain(HOME_UNIT);
  });

  it('gives each its own, but for the ones still to be drawn', () => {
    const doors = ENTERED.map((place) => thresholdOf(place));
    const own = (door: ThresholdId): boolean =>
      !BORROWED.includes(door) && doors.filter((other) => other === door).length === 1;
    const sharing = ENTERED.filter((place) => !own(thresholdOf(place)));
    expect(sharing.map(short)).toEqual(STILL_TO_DRAW);
  });

  it('lends only pictures with no name on them, never 3B or another place', () => {
    for (const place of ENTERED.filter((id) => STILL_TO_DRAW.includes(short(id)))) {
      expect(BORROWED, place).toContain(thresholdOf(place));
    }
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
