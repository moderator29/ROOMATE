/**
 * Leafy Modern: the homes the founder ruled on 15 December (DECISIONS,
 * 02:00 UTC), "pick from the two to do 3rd one".
 *
 * What these match, as CLAUDE.md §5 asks:
 * - `ref-modern-duplex-row.jpg`: cream horizontal boards on the upper box
 *   over a dark split-stone ground floor, big black-framed windows, a thin
 *   dark roof edge, garages and house numbers.
 * - `ref-leafy-suburb-street.jpg`: the pitched roofs, porches and warm doors
 *   that make a street lived in, so the row never reads as copy-paste.
 *
 * The flat-roofed duplexes in `duplex.ts` are the row's backbone; these are
 * its cousins (two gabled houses in the same palette, each with an accent
 * door) and the apartment block the roommates' friends live in: the same
 * cream over charcoal at six storeys, with balconies, a glazed lobby, a lift
 * and a stair.
 */

import { bays, type BayDef, type BuildingDesign } from '../kit.js';

const wall = (width: number): BayDef => ({ module: 'wall', width });

/** A gable to the street: the pitched cousin, cream boards up into the gable, an oak door. */
export const LEAFY_GABLE: BuildingDesign = {
  id: 'leafy-gable',
  kind: 'duplex',
  label: 'Leafy house, gable to the street',
  volumes: [
    {
      id: 'ground',
      x: -6.2,
      z: -17,
      width: 8.4,
      depth: 11,
      base: 0,
      storeys: ['residential'],
      finish: 'stone-charcoal',
      faces: {
        front: {
          typical: [
            { module: 'window-tall', width: 3.2 },
            wall(0.8),
            { module: 'door', width: 1.5, opens: 'home', canopy: true, finish: 'timber-honey' },
            wall(0.6),
            { module: 'window', width: 1.6 },
          ],
        },
        left: {
          typical: [{ module: 'window', width: 1.6 }, wall(4), { module: 'window', width: 1.2 }],
        },
        back: { typical: [{ module: 'window-tall', width: 5.6 }] },
      },
      roof: { type: 'parapet', parapet: 0.2, coping: 'metal-black' },
    },
    {
      id: 'garage',
      x: 2.2,
      z: -14.5,
      width: 4.4,
      depth: 8.5,
      base: 0,
      storeys: ['residential'],
      finish: 'stone-charcoal',
      faces: { front: { typical: [{ module: 'garage', width: 3.3 }] } },
      roof: { type: 'parapet', parapet: 0.25, coping: 'metal-black' },
    },
    {
      id: 'upper',
      x: -6.2,
      z: -17,
      width: 8.4,
      depth: 11,
      base: 3,
      storeys: ['residential'],
      finish: 'cladding-cream',
      faces: {
        front: {
          typical: [
            wall(0.8),
            { module: 'window-box', width: 3.6 },
            wall(1),
            { module: 'window', width: 1.4 },
          ],
        },
        left: {
          typical: [{ module: 'window', width: 1.8 }, wall(4.5), { module: 'window', width: 1.2 }],
        },
        right: {
          typical: [{ module: 'window', width: 1.4 }, wall(5), { module: 'window', width: 1.4 }],
        },
        back: {
          typical: [{ module: 'window', width: 2 }, wall(1.4), { module: 'window', width: 2 }],
        },
      },
      roof: {
        type: 'gable',
        parapet: 0,
        coping: 'metal-graphite',
        cover: 'metal-graphite',
        pitch: 38,
        ridge: 'z',
        overhang: 0.45,
      },
    },
  ],
  lot: {
    width: 15,
    depth: 26,
    patches: [
      { surface: 'lawn', x: -7.5, z: -6, width: 4.3, depth: 6 },
      { surface: 'paving', x: -3.2, z: -6, width: 1.4, depth: 6 },
      { surface: 'lawn', x: -1.8, z: -6, width: 3.9, depth: 6 },
      { surface: 'driveway', x: 2.1, z: -6, width: 4.6, depth: 6 },
      { surface: 'lawn', x: 6.7, z: -6, width: 0.8, depth: 6 },
      { surface: 'lawn', x: -7.5, z: -26, width: 15, depth: 9 },
    ],
    hedges: [
      { x: -7.4, z: -1.1, width: 4, depth: 0.8, height: 1.0 },
      { x: -1.7, z: -1.1, width: 3.6, depth: 0.8, height: 1.0 },
      { x: -7.5, z: -25.5, width: 0.7, depth: 24, height: 1.6 },
    ],
    walls: [{ x: 6.8, z: -6, width: 0.3, depth: 5.9, height: 0.5, finish: 'concrete-pale' }],
    trees: [
      { x: -5.8, z: -3.6, height: 5.4 },
      { x: 3.5, z: -21.5, height: 6.5 },
    ],
    lights: [
      { x: -3.6, z: -2.4 },
      { x: -3.6, z: -5 },
    ],
  },
  /* A dog-leg from the hall into the gabled storey. A house: no lift. */
  vertical: {
    stairs: [
      { id: 'stair', volume: 'upper', through: ['ground'], x: -5.9, z: -16.7, faces: 'front' },
    ],
  },
};

/** Wide and low under a ridge along the street: sand boards, graphite stone, a honey door. */
export const LEAFY_EAVES: BuildingDesign = {
  id: 'leafy-eaves',
  kind: 'duplex',
  label: 'Leafy house, eaves to the street',
  volumes: [
    {
      id: 'ground',
      x: -6.5,
      z: -16,
      width: 13,
      depth: 10,
      base: 0,
      storeys: ['residential'],
      finish: 'stone-graphite',
      faces: {
        front: {
          typical: [
            { module: 'garage', width: 3.3 },
            wall(1),
            { module: 'door', width: 1.4, opens: 'home', canopy: true, finish: 'timber-ash' },
            wall(0.6),
            { module: 'window-tall', width: 4.2 },
          ],
        },
        right: {
          typical: [{ module: 'window', width: 1.6 }, wall(3.5), { module: 'window', width: 1.6 }],
        },
        back: {
          typical: [{ module: 'window-tall', width: 4.6 }, wall(2), { module: 'window', width: 2 }],
        },
      },
      roof: { type: 'parapet', parapet: 0.2, coping: 'metal-black' },
    },
    {
      id: 'upper',
      x: -6.5,
      z: -16,
      width: 13,
      depth: 10,
      base: 3,
      storeys: ['residential'],
      finish: 'cladding-sand',
      faces: {
        front: {
          typical: [
            wall(0.6),
            { module: 'window', width: 1.6 },
            wall(1.2),
            { module: 'balcony', width: 3.2 },
            wall(1.2),
            { module: 'window-box', width: 3 },
          ],
        },
        left: {
          typical: [{ module: 'window', width: 1.4 }, wall(4), { module: 'window', width: 1.4 }],
        },
        right: {
          typical: [{ module: 'window', width: 1.4 }, wall(4), { module: 'window', width: 1.4 }],
        },
        back: { typical: bays(3, { module: 'window', width: 1.8 }) },
      },
      roof: {
        type: 'gable',
        parapet: 0,
        coping: 'metal-black',
        cover: 'metal-black',
        pitch: 28,
        ridge: 'x',
        overhang: 0.6,
      },
    },
  ],
  lot: {
    width: 16,
    depth: 26,
    patches: [
      { surface: 'driveway', x: -6.4, z: -6, width: 4.4, depth: 6 },
      { surface: 'paving', x: -1.7, z: -6, width: 1.4, depth: 6 },
      { surface: 'lawn', x: -0.3, z: -6, width: 8.3, depth: 6 },
      { surface: 'lawn', x: -8, z: -6, width: 1.6, depth: 6 },
      { surface: 'lawn', x: -8, z: -26, width: 16, depth: 10 },
    ],
    hedges: [
      { x: -0.1, z: -1.1, width: 7.8, depth: 0.8, height: 1.1 },
      { x: 7.4, z: -25.5, width: 0.6, depth: 24, height: 1.6 },
    ],
    walls: [{ x: -8, z: -6, width: 0.3, depth: 5.9, height: 0.5, finish: 'concrete-pale' }],
    trees: [
      { x: 4.6, z: -3.4, height: 5.8 },
      { x: -4, z: -21.5, height: 6.2 },
    ],
    lights: [
      { x: -1, z: -2.4 },
      { x: -1, z: -5 },
    ],
  },
  vertical: {
    stairs: [
      { id: 'stair', volume: 'upper', through: ['ground'], x: 3.2, z: -15.7, faces: 'front' },
    ],
  },
};

/**
 * The Leafy block: six storeys of flats in the street's own palette. A
 * glazed lobby on charcoal stone, cream boards above with glass balconies
 * every other bay, a thin dark roof edge. Two lifts from the lobby to every
 * floor and a stair beside them (the founder: apartment blocks have lifts).
 */
export const LEAFY_BLOCK: BuildingDesign = {
  id: 'leafy-block',
  kind: 'block',
  label: 'Leafy apartment block, six storeys',
  volumes: [
    {
      id: 'lobby',
      x: -11,
      z: -25,
      width: 22,
      depth: 16,
      base: 0,
      storeys: ['lobby'],
      finish: 'stone-charcoal',
      faces: {
        front: {
          typical: [
            { module: 'window-tall', width: 5 },
            wall(0.6),
            { module: 'door', width: 2.2, opens: 'lobby', canopy: true },
            wall(0.6),
            { module: 'window-tall', width: 5 },
            wall(0.6),
            { module: 'window-tall', width: 4.2 },
          ],
        },
        left: {
          typical: [{ module: 'window-tall', width: 4 }, wall(6), { module: 'window', width: 2 }],
        },
        right: {
          typical: [{ module: 'window', width: 2 }, wall(6), { module: 'window-tall', width: 4 }],
        },
      },
      roof: { type: 'parapet', parapet: 0.2, coping: 'metal-black' },
    },
    {
      id: 'flats',
      x: -11,
      z: -25,
      width: 22,
      depth: 16,
      base: 4.5,
      storeys: ['residential', 'residential', 'residential', 'residential', 'residential'],
      finish: 'cladding-cream',
      slabEdge: 'metal-black',
      faces: {
        front: {
          typical: [
            { module: 'window', width: 1.6 },
            wall(0.5),
            { module: 'balcony', width: 3.2 },
            wall(0.5),
            { module: 'window', width: 1.6 },
            wall(0.5),
            { module: 'balcony', width: 3.2 },
            wall(0.5),
            { module: 'window', width: 1.6 },
            wall(0.5),
            { module: 'balcony', width: 3.2 },
            wall(0.5),
            { module: 'window', width: 1.6 },
          ],
        },
        left: {
          typical: [
            { module: 'window', width: 1.8 },
            wall(3),
            { module: 'loggia', width: 3.4 },
            wall(3),
            { module: 'window', width: 1.8 },
          ],
        },
        right: {
          typical: [
            { module: 'window', width: 1.8 },
            wall(3),
            { module: 'loggia', width: 3.4 },
            wall(3),
            { module: 'window', width: 1.8 },
          ],
        },
        back: {
          typical: bays(6, { module: 'window', width: 1.8 }).flatMap((bay) => [bay, wall(1.2)]),
        },
      },
      roof: {
        type: 'parapet',
        parapet: 0.15,
        coping: 'metal-black',
        items: [
          { kind: 'lift-overrun', x: 0, z: -15.2, width: 5, depth: 2.8, height: 2.6 },
          { kind: 'solar', x: -6, z: -20, width: 7, depth: 5 },
          { kind: 'ac-unit', x: 7, z: -12, count: 3 },
        ],
      },
    },
  ],
  lot: {
    width: 30,
    depth: 32,
    patches: [
      { surface: 'paving', x: -15, z: -9, width: 30, depth: 9 },
      { surface: 'lawn', x: -15, z: -25, width: 3.8, depth: 16 },
      { surface: 'lawn', x: 11.2, z: -25, width: 3.8, depth: 16 },
      { surface: 'lawn', x: -15, z: -32, width: 30, depth: 7 },
    ],
    hedges: [
      { x: -14.6, z: -1.2, width: 9, depth: 0.8, height: 0.9 },
      { x: 5.6, z: -1.2, width: 9, depth: 0.8, height: 0.9 },
    ],
    walls: [],
    trees: [
      { x: -13, z: -5, height: 6.5 },
      { x: 13, z: -5, height: 6.5 },
      { x: -13, z: -18, height: 7 },
      { x: 13, z: -18, height: 7 },
    ],
    lights: [
      { x: -2.5, z: -3 },
      { x: 2.5, z: -3 },
      { x: -2.5, z: -6.5 },
      { x: 2.5, z: -6.5 },
    ],
  },
  vertical: {
    lifts: [
      {
        id: 'residents',
        volume: 'flats',
        through: ['lobby'],
        x: -2,
        z: -15,
        faces: 'front',
        cars: 2,
        finish: 'stone-pale',
      },
    ],
    stairs: [{ id: 'stair', volume: 'flats', through: ['lobby'], x: 6, z: -24.6, faces: 'front' }],
    lobby: {
      volume: 'lobby',
      zone: 'tower-lobby',
      floor: 'terrazzo',
      desk: { x: -7, z: -12.5, faces: 'front' },
      seats: [{ x: 5, z: -12 }],
      totem: { x: 2.6, z: -10 },
    },
  },
};
