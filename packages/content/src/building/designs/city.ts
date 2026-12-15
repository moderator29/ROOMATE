/**
 * The first city buildings of kit v1: a six-storey block of flats over
 * shops, a thirty-storey glass office tower, and a four-level car park with
 * a roof deck.
 *
 * Matching the skyline and street references of 14 December
 * (`docs/refs/benchmark/2026-12-14-quality-bar/ref-skyline-boulevard.jpg`,
 * `ref-downtown-crossing.jpg`, `ref-residential-street.jpg`): glass towers
 * with mullions and a crown of plant, mid-rise blocks with balconies and
 * shopfronts at the pavement, and a working car park you can see into.
 * Real heights: a shop ground floor is 4.5 m, a flat 3.0 m, an office 3.5 m.
 */

import { bays, type BayDef, type BuildingDesign } from '../kit.js';

const wall = (width: number): BayDef => ({ module: 'wall', width });
const curtain: BayDef = { module: 'curtain', width: 1.5 };
const opening: BayDef = { module: 'opening', width: 6.8 };

/** Six storeys: shops on the ground floor, five floors of flats with balconies and loggias. */
export const BLOCK_SIX: BuildingDesign = {
  id: 'block-six',
  kind: 'block',
  label: 'Six-storey block over shops',
  volumes: [
    {
      id: 'shops',
      x: -12,
      z: -17,
      width: 24,
      depth: 14,
      base: 0,
      storeys: ['shop'],
      finish: 'stone-graphite',
      faces: {
        front: {
          typical: [
            { module: 'shopfront', width: 7.2, opens: 'shop-1' },
            { module: 'door', width: 2.4, opens: 'lobby', canopy: true },
            { module: 'shopfront', width: 6.8, opens: 'shop-2' },
            { module: 'shopfront', width: 6.8, opens: 'shop-3' },
          ],
        },
        left: { typical: [wall(7.6), { module: 'shopfront', width: 5.2, opens: 'shop-1' }] },
        back: {
          typical: [
            { module: 'door', width: 1.6, opens: 'service' },
            wall(14),
            { module: 'window', width: 2 },
          ],
        },
      },
      roof: { type: 'parapet', parapet: 0.3, coping: 'metal-black' },
    },
    {
      id: 'flats',
      x: -11.7,
      z: -16.7,
      width: 23.4,
      depth: 13.1,
      base: 4.5,
      storeys: ['residential', 'residential', 'residential', 'residential', 'residential'],
      finish: 'cladding-sand',
      slabEdge: 'concrete-pale',
      faces: {
        front: {
          typical: [
            { module: 'window', width: 2.2 },
            { module: 'balcony', width: 3.4 },
            { module: 'window', width: 2.2 },
            wall(0.8),
            { module: 'loggia', width: 3.4 },
            wall(0.8),
            { module: 'window', width: 2.2 },
            { module: 'balcony', width: 3.4 },
            { module: 'window', width: 2.2 },
          ],
        },
        left: {
          typical: [
            { module: 'window', width: 1.8 },
            wall(2),
            { module: 'window-box', width: 2.2 },
            wall(2),
            { module: 'window', width: 1.8 },
          ],
        },
        right: {
          typical: [
            { module: 'window', width: 1.8 },
            wall(2),
            { module: 'window', width: 1.8 },
            wall(2),
            { module: 'window', width: 1.8 },
          ],
        },
        back: {
          typical: bays(7, { module: 'window', width: 1.8 }).flatMap((bay) => [bay, wall(1.2)]),
        },
      },
      roof: {
        type: 'parapet',
        parapet: 0.9,
        coping: 'metal-graphite',
        items: [
          { kind: 'lift-overrun', x: 0, z: -10 },
          { kind: 'tank', x: -7.2, z: -13.6, count: 2 },
          { kind: 'plant', x: 6.5, z: -13.4 },
          { kind: 'solar', x: -5.6, z: -7.4, width: 7, depth: 4.6 },
          { kind: 'antenna', x: 9, z: -6.4, height: 5 },
          { kind: 'vent', x: 3, z: -6 },
          { kind: 'vent', x: 4, z: -6 },
        ],
      },
    },
  ],
  /* One lift and a stair from the shops' service corridor to every flat landing. */
  vertical: {
    lifts: [
      {
        id: 'lift',
        volume: 'flats',
        through: ['shops'],
        x: 3,
        z: -13,
        faces: 'back',
        cars: 1,
        finish: 'render-white',
      },
    ],
    /* From the street door, not from the first floor of flats: residents walk in at the pavement. */
    stairs: [
      { id: 'stair', volume: 'flats', through: ['shops'], x: -2.4, z: -12.4, faces: 'front' },
    ],
  },
  lot: {
    width: 30,
    depth: 22,
    patches: [
      { surface: 'paving', x: -15, z: -3, width: 30, depth: 3 },
      { surface: 'gravel', x: -15, z: -22, width: 30, depth: 5 },
    ],
    hedges: [],
    walls: [
      { x: -14.6, z: -2.6, width: 1.6, depth: 1.6, height: 0.5, finish: 'stone-graphite' },
      { x: 13, z: -2.6, width: 1.6, depth: 1.6, height: 0.5, finish: 'stone-graphite' },
    ],
    trees: [
      { x: -13.8, z: -1.8, height: 6 },
      { x: 13.8, z: -1.8, height: 6.4 },
    ],
    lights: [],
  },
};

/** Thirty storeys of glass: a stone-framed lobby, twenty-six office floors, a set-back crown and its plant. */
export const TOWER_GLASS: BuildingDesign = {
  id: 'tower-glass',
  kind: 'tower',
  label: 'Thirty-storey glass office tower',
  volumes: [
    {
      id: 'shaft',
      x: -15,
      z: -38,
      width: 30,
      depth: 30,
      base: 0,
      storeys: ['lobby', ...Array.from({ length: 26 }, () => 'office' as const)],
      finish: 'stone-pale',
      faces: {
        front: {
          ground: [
            wall(1.6),
            { module: 'shopfront', width: 12, opens: 'lobby' },
            wall(2.4),
            { module: 'shopfront', width: 12, opens: 'cafe' },
          ],
          typical: bays(20, curtain),
        },
        back: {
          ground: [wall(4), { module: 'door', width: 2.2, opens: 'service' }, wall(23)],
          typical: bays(20, curtain),
        },
        left: {
          ground: [wall(6), { module: 'shopfront', width: 12, opens: 'cafe' }, wall(10.8)],
          typical: bays(19, curtain),
        },
        right: { ground: [wall(28.8)], typical: bays(19, curtain) },
      },
      roof: { type: 'parapet', parapet: 1.2, coping: 'metal-graphite' },
    },
    {
      id: 'crown',
      x: -13,
      z: -36,
      width: 26,
      depth: 26,
      base: 95.5,
      storeys: ['office', 'office', 'plant'],
      finish: 'metal-graphite',
      faces: {
        front: { typical: bays(17, curtain), top: [{ module: 'louvre', width: 26 }] },
        back: { typical: bays(17, curtain), top: [{ module: 'louvre', width: 26 }] },
        left: { typical: bays(16, curtain), top: [{ module: 'louvre', width: 25.4 }] },
        right: { typical: bays(16, curtain), top: [{ module: 'louvre', width: 25.4 }] },
      },
      roof: {
        type: 'parapet',
        parapet: 1.1,
        coping: 'metal-graphite',
        items: [
          { kind: 'lift-overrun', x: -3, z: -23, width: 4, depth: 6, height: 4 },
          { kind: 'lift-overrun', x: 3, z: -23, width: 4, depth: 6, height: 4 },
          { kind: 'plant', x: -7, z: -30, width: 5, depth: 3, count: 2 },
          { kind: 'tank', x: 8, z: -16, width: 2.4, count: 2 },
          { kind: 'cradle', x: 9, z: -31 },
          { kind: 'antenna', x: 0, z: -14.5, height: 18 },
        ],
      },
    },
  ],
  /*
   * A working lobby behind the stone frame: reception, security gates, two
   * banks of four lifts back to back in the core, and a stair each side.
   */
  vertical: {
    lifts: [
      { id: 'low', volume: 'shaft', x: 0, z: -24, faces: 'front', cars: 4, finish: 'stone-pale' },
      { id: 'high', volume: 'shaft', x: 0, z: -28.8, faces: 'back', cars: 4, finish: 'stone-pale' },
    ],
    stairs: [
      { id: 'stair-east', volume: 'shaft', x: 7.2, z: -31.6, faces: 'front' },
      { id: 'stair-west', volume: 'shaft', x: -10.2, z: -31.6, faces: 'front' },
    ],
    lobby: {
      volume: 'shaft',
      zone: 'tower-lobby',
      floor: 'terrazzo',
      desk: { x: -8.5, z: -16.5, faces: 'front' },
      gates: { x: 0, z: -18.5, count: 6 },
      seats: [{ x: 8.5, z: -13 }],
      totem: { x: -11.5, z: -10.2 },
    },
  },
  lot: {
    width: 44,
    depth: 44,
    patches: [{ surface: 'paving', x: -22, z: -8, width: 44, depth: 8 }],
    hedges: [
      { x: -20.6, z: -6.4, width: 4, depth: 1.6, height: 0.85 },
      { x: 16.6, z: -6.4, width: 4, depth: 1.6, height: 0.85 },
    ],
    walls: [
      { x: -20.8, z: -6.6, width: 4.4, depth: 2, height: 0.6, finish: 'stone-pale' },
      { x: 16.4, z: -6.6, width: 4.4, depth: 2, height: 0.6, finish: 'stone-pale' },
    ],
    trees: [
      { x: -12, z: -3, height: 7 },
      { x: -4, z: -3, height: 6.6 },
      { x: 4, z: -3, height: 7.2 },
      { x: 12, z: -3, height: 6.8 },
    ],
    lights: [],
  },
};

/** Four open decks and a roof deck: ramps, marked bays, wheel stops, strip lights, a stair core. */
export const CAR_PARK: BuildingDesign = {
  id: 'car-park',
  kind: 'car-park',
  label: 'Multi-level car park',
  volumes: [
    {
      id: 'decks',
      x: -16,
      z: -36,
      width: 34,
      depth: 32,
      base: 0,
      storeys: ['parking', 'parking', 'parking', 'parking'],
      finish: 'concrete-pale',
      faces: {
        front: {
          ground: [
            opening,
            opening,
            opening,
            opening,
            { module: 'opening', width: 6.8, opens: 'vehicle-entry' },
          ],
          typical: bays(5, opening),
        },
        back: { typical: bays(5, opening) },
        left: { typical: bays(4, { module: 'opening', width: 7.85 }) },
        right: { typical: bays(4, { module: 'opening', width: 7.85 }) },
      },
      roof: {
        type: 'deck',
        parapet: 1.1,
        coping: 'concrete-grey',
        items: [
          { kind: 'lamp-post', x: -8, z: -28 },
          { kind: 'lamp-post', x: 6, z: -28 },
          { kind: 'lamp-post', x: -8, z: -12 },
          { kind: 'lamp-post', x: 6, z: -12 },
        ],
      },
    },
    {
      id: 'core',
      x: -20,
      z: -24,
      width: 4,
      depth: 9,
      base: 0,
      storeys: ['core', 'core', 'core', 'core'],
      finish: 'concrete-grey',
      faces: {
        left: { typical: bays(5, curtain) },
        front: {
          ground: [{ module: 'door', width: 1.8, opens: 'car-park' }],
          typical: [{ module: 'window', width: 1.6 }],
        },
      },
      roof: {
        type: 'parapet',
        parapet: 0.3,
        coping: 'metal-black',
        items: [{ kind: 'lift-overrun', x: -18, z: -19.5, width: 2.4, depth: 2.6, height: 2.6 }],
      },
    },
  ],
  ramps: [
    { x: 13.8, z: -30, width: 3.6, length: 14, fromLevel: 0, climbs: '-z' },
    { x: 13.8, z: -30, width: 3.6, length: 14, fromLevel: 1, climbs: '+z' },
    { x: 13.8, z: -30, width: 3.6, length: 14, fromLevel: 2, climbs: '-z' },
    { x: 13.8, z: -30, width: 3.6, length: 14, fromLevel: 3, climbs: '+z' },
  ],
  bayRuns: [0, 1, 2, 3, 4].flatMap((level) => [
    { level, x: -15.6, z: -35.6, count: 11, nose: '-z' as const },
    { level, x: -15.6, z: -24.6, count: 11, nose: '-z' as const },
    { level, x: -15.6, z: -19.6, count: 11, nose: '+z' as const },
    { level, x: -15.6, z: -9.3, count: 11, nose: '+z' as const },
  ]),
  columns: [{ x: -8.1, z: -24.6, countX: 3, countZ: 2, spacingX: 7.5, spacingZ: 10, size: 0.5 }],
  /* The core: a lift to every deck and the stair behind the curtain wall. */
  vertical: {
    lifts: [
      {
        id: 'lift',
        volume: 'core',
        x: -18,
        z: -15.3,
        faces: 'front',
        cars: 1,
        finish: 'concrete-grey',
      },
    ],
    stairs: [{ id: 'stair', volume: 'core', x: -19.5, z: -23.7, faces: 'front', open: true }],
  },
  lot: {
    width: 40,
    depth: 36,
    patches: [
      { surface: 'paving', x: -20, z: -4, width: 31.2, depth: 4 },
      { surface: 'driveway', x: 11.2, z: -4.2, width: 6.8, depth: 4.2 },
      { surface: 'paving', x: 18, z: -4, width: 2, depth: 4 },
    ],
    hedges: [],
    walls: [
      { x: 9.6, z: -3.6, width: 1.2, depth: 1.2, height: 2.4, finish: 'render-white' },
      { x: 10.8, z: -3.05, width: 4.2, depth: 0.1, height: 0.1, lift: 1.0, finish: 'paint-white' },
    ],
    trees: [
      { x: -17, z: -2, height: 5.5 },
      { x: -6, z: -2, height: 5.8 },
    ],
    lights: [],
  },
};
