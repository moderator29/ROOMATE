/**
 * Who is in the grocer's and in the bar on the square: a keeper, whoever is
 * looking at a shelf or sitting over a glass, and people in and out all day.
 * They stand where somebody coming in by the door sees them.
 */

import type { BustleSpot, PlaceBustleDef } from './bustle.js';
import { GREEN_CRATE } from './grocer.js';
import type { PlaceCrowdDef } from './people.js';
import { THE_LONG_NIGHT } from './social-venue.js';

/** Quiet at night, busy round lunch and after work. */
const SHOP_DAY = [
  0.2, 0.2, 0.2, 0.2, 0.2, 0.3, 0.5, 0.8, 0.9, 0.8, 0.8, 1, 1, 1, 0.8, 0.8, 0.9, 1, 1, 0.8, 0.6,
  0.5, 0.3, 0.2,
];
const BAR_DAY = [
  0.8, 0.5, 0.3, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.3, 0.3, 0.5, 0.7, 0.6, 0.4, 0.4, 0.6, 0.8, 0.9, 1,
  1, 1, 1, 0.9,
];

const at = (
  id: string,
  x: number,
  z: number,
  facing: number,
  linger = { min: 6, max: 20 },
): BustleSpot => ({ id, x, z, facing, linger, spread: 0.2 });

function inAndOut(
  seed: string,
  people: number,
  busyByHour: readonly number[],
  door: { readonly x: number; readonly z: number },
  spots: readonly BustleSpot[],
  shopping: number,
): PlaceBustleDef {
  const any = spots.map(({ id }) => id);
  return {
    seed,
    people,
    busyByHour,
    pace: { min: 0.7, max: 1.05 },
    doors: [{ id: 'street', ...door, inward: 180, outsideM: 1.4 }],
    spots,
    seats: [],
    trips: [
      {
        id: 'a-look-round',
        weight: 1,
        from: ['street'],
        steps: [{ at: any }, { at: any, chance: 0.7 }],
        to: ['street'],
        carry: { shopping, phone: 0.2 },
      },
    ],
  };
}

export const GREEN_CRATE_CROWD: PlaceCrowdDef = {
  interior: GREEN_CRATE,
  posted: [
    { id: 'crate-orla', model: 'cook', x: 1.9, z: 1.2, facing: 10, busy: true, floorY: 0.2 },
  ],
  walkers: [],
  visitors: [
    {
      id: 'crate-shelf',
      model: 'banker',
      seats: [],
      stand: { x: 1.8, z: 6.3, facing: 270 },
      busy: true,
    },
    {
      id: 'crate-undecided',
      model: 'student',
      seats: [],
      stand: { x: 3.55, z: 6.45, facing: 180 },
      busy: false,
    },
  ],
  bustle: inAndOut(
    'green-crate',
    4,
    SHOP_DAY,
    { x: 5.2, z: 9.2 },
    [
      at('fruit', 1.8, 5, 270),
      at('island', 4.4, 3.5, 0),
      at('dry-goods', 7.6, 6.1, 180),
      at('back-shelf', 7.2, 1.2, 180),
      at('till', 3.3, 3.1, 180, { min: 8, max: 16 }),
    ],
    0.8,
  ),
  together: true,
};

export const LONG_NIGHT_CROWD: PlaceCrowdDef = {
  interior: THE_LONG_NIGHT,
  posted: [{ id: 'long-night-bar', model: 'server', x: 2.6, z: 0.75, facing: 0, busy: true }],
  walkers: [],
  visitors: [
    { id: 'long-night-armchair', model: 'banker', seats: ['venue-armchair-14'] },
    { id: 'long-night-friend', model: 'musician', seats: ['venue-armchair-15'] },
    {
      id: 'long-night-wall',
      model: 'techbro',
      seats: [],
      stand: { x: 3.7, z: 6.6, facing: 200 },
      busy: true,
    },
    {
      id: 'long-night-barrel-a',
      model: 'rider',
      seats: [],
      stand: { x: 2.25, z: 5.7, facing: 255 },
      busy: true,
    },
    {
      id: 'long-night-barrel-b',
      model: 'influencer',
      seats: [],
      stand: { x: 2.05, z: 4.75, facing: 315 },
      busy: false,
    },
  ],
  bustle: inAndOut(
    'the-long-night',
    4,
    BAR_DAY,
    { x: 4.2, z: 11.1 },
    [
      at('bar', 3.3, 3.4, 180, { min: 12, max: 40 }),
      at('stage', 4.9, 7.4, 60, { min: 8, max: 25 }),
      at('fire', 7.3, 1.3, 90, { min: 10, max: 30 }),
    ],
    0,
  ),
  together: true,
};
