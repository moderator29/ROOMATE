/**
 * Homes by character: the house each raccoon's life earns.
 *
 * The Boss's duplex matches `docs/refs/benchmark/2026-12-14-architecture-interiors/ref-modern-villa-evening.jpg`:
 * a glass ground floor under a deep white frame that pushes the upper storey
 * forward as a lit box, a timber soffit with downlights, a full-width
 * balcony behind glass; a board-marked concrete tower with a stair of tall
 * glazing beside it; a double garage under a terrace; a shallow reflecting
 * pool along the front, a swimming pool behind, white boundary walls and a
 * gate. At dusk it is the warmest thing on the street.
 *
 * Lot 30 m by 36 m. Front building line 8 m behind the boundary.
 */

import type { BayDef, BuildingDesign } from '../kit.js';

const wall = (width: number): BayDef => ({ module: 'wall', width });

export const BOSS_DUPLEX: BuildingDesign = {
  id: 'boss-duplex',
  kind: 'duplex',
  label: "The Boss's duplex",
  volumes: [
    {
      id: 'ground',
      x: -8,
      z: -22,
      width: 14,
      depth: 14,
      base: 0,
      storeys: ['residential'],
      finish: 'render-white',
      faces: {
        front: {
          typical: [
            { module: 'window-tall', width: 4.4 },
            wall(0.4),
            { module: 'door', width: 1.9, opens: 'home' },
            wall(0.4),
            { module: 'window-tall', width: 4.4 },
          ],
        },
        back: {
          typical: [
            { module: 'window-tall', width: 5.4 },
            wall(1),
            { module: 'window-tall', width: 5.4 },
          ],
        },
        left: { typical: [wall(4), { module: 'window', width: 2.4 }] },
      },
      /* No parapet: the upper storey's frame and balcony sit on this roof. */
      roof: { type: 'parapet', parapet: 0, coping: 'render-white' },
    },
    {
      id: 'upper',
      x: -8,
      z: -22,
      width: 14,
      depth: 12.6,
      base: 3,
      storeys: ['residential'],
      finish: 'render-white',
      faces: {
        front: {
          typical: [
            { module: 'window-tall', width: 3.6 },
            wall(0.3),
            { module: 'window-tall', width: 3.6 },
            wall(0.3),
            { module: 'window-tall', width: 3.6 },
          ],
        },
        back: {
          typical: [
            { module: 'window', width: 2.6 },
            wall(1.4),
            { module: 'window', width: 2.6 },
            wall(1.4),
            { module: 'window', width: 2.6 },
          ],
        },
        left: {
          typical: [{ module: 'window', width: 1.8 }, wall(5), { module: 'window', width: 1.8 }],
        },
      },
      roof: {
        type: 'parapet',
        parapet: 0.6,
        coping: 'render-white',
        frame: { projection: 2.4, band: 1.0, soffit: 'timber-honey', floor: true },
        items: [
          { kind: 'solar', x: -3, z: -17.5, width: 5, depth: 4.6 },
          { kind: 'ac-unit', x: 3.4, z: -20.6, count: 2 },
          { kind: 'skylight', x: 2.4, z: -14 },
        ],
      },
    },
    {
      id: 'tower',
      x: 6,
      z: -20,
      width: 3.6,
      depth: 10,
      base: 0,
      storeys: ['residential', 'residential', 'residential'],
      finish: 'concrete-grey',
      faces: {
        front: {
          typical: [
            wall(0.5),
            { module: 'window-tall', width: 1.9 },
            { module: 'fins', width: 0.9, finish: 'timber-honey' },
          ],
        },
        right: { typical: [{ module: 'window', width: 1.2 }, wall(6)] },
      },
      roof: {
        type: 'parapet',
        parapet: 0.3,
        coping: 'metal-black',
        items: [{ kind: 'vent', x: 7.8, z: -15 }],
      },
    },
    {
      id: 'garage',
      x: -14.2,
      z: -17,
      width: 6.2,
      depth: 8.4,
      base: 0,
      storeys: ['residential'],
      finish: 'stone-charcoal',
      faces: { front: { typical: [{ module: 'garage', width: 5.4 }] } },
      roof: {
        type: 'terrace',
        parapet: 0.4,
        coping: 'metal-black',
        balustrade: ['front', 'left'],
        items: [{ kind: 'planter', x: -11.1, z: -9.2, width: 5, depth: 0.7 }],
      },
    },
  ],
  lot: {
    width: 30,
    depth: 36,
    patches: [
      { surface: 'driveway', x: -14.2, z: -8.6, width: 6.2, depth: 8.2 },
      { surface: 'lawn', x: -8, z: -8, width: 21.7, depth: 7.6 },
      { surface: 'paving', x: -2.4, z: -7.9, width: 2.6, depth: 7.5 },
      { surface: 'deck', x: -7.8, z: -7.6, width: 5.2, depth: 2.2 },
      { surface: 'pool', x: 0.6, z: -6.8, width: 7.2, depth: 1.8 },
      { surface: 'bed', x: 0.6, z: -4.6, width: 7.2, depth: 1.2 },
      { surface: 'bed', x: -7.8, z: -4.6, width: 5.2, depth: 1.2 },
      { surface: 'bed', x: 9.8, z: -20, width: 4.6, depth: 11.6 },
      { surface: 'lawn', x: -14.6, z: -35.6, width: 29.2, depth: 13.4 },
      { surface: 'deck', x: -9, z: -33.4, width: 15.6, depth: 10.4 },
      { surface: 'pool', x: -7.6, z: -32, width: 12.8, depth: 5.2 },
      { surface: 'bed', x: -14.4, z: -35.4, width: 4.6, depth: 13 },
    ],
    hedges: [{ x: 8.4, z: -35.4, width: 6, depth: 1, height: 1.6 }],
    walls: [
      /* White boundary: a low wall to the street (knee height, so the garden reads) with a gate gap, tall walls down the sides and back. */
      { x: -15, z: -0.4, width: 11.6, depth: 0.3, height: 0.9, finish: 'render-white' },
      { x: 0.4, z: -0.4, width: 14.6, depth: 0.3, height: 0.9, finish: 'render-white' },
      { x: -3.9, z: -0.5, width: 0.5, depth: 0.5, height: 1.6, finish: 'render-white' },
      { x: 0, z: -0.5, width: 0.5, depth: 0.5, height: 1.6, finish: 'render-white' },
      { x: -15, z: -36, width: 0.3, depth: 35.5, height: 2.1, finish: 'render-white' },
      { x: 14.7, z: -36, width: 0.3, depth: 35.5, height: 2.1, finish: 'render-white' },
      { x: -15, z: -36, width: 30, depth: 0.3, height: 2.1, finish: 'render-white' },
    ],
    trees: [
      { x: 11.6, z: -4, height: 6.4 },
      { x: -12.4, z: -24, height: 7 },
      { x: 11.8, z: -28, height: 6.2 },
    ],
    lights: [
      { x: -2.8, z: -2 },
      { x: -2.8, z: -5 },
      { x: 0.6, z: -2 },
      { x: 0.6, z: -5 },
      { x: -7.6, z: -0.9 },
    ],
  },
  /*
   * The tower is the Boss's stair and his lift: a dog-leg to the third
   * storey, and a one-car home lift beside it, because the Boss would. The
   * only house in the kit with a lift (HOMES, 15 December, DECISIONS).
   */
  vertical: {
    stairs: [{ id: 'stair', volume: 'tower', x: 6.3, z: -19.7, faces: 'front' }],
    lifts: [
      {
        id: 'home',
        volume: 'tower',
        x: 7.8,
        z: -10.2,
        faces: 'front',
        cars: 1,
        finish: 'metal-black',
      },
    ],
  },
};

/*
 * The modern bungalow neighbourhood: one storey, long and low, each with its
 * own roofline. Matching `ref-villa-pergola-terrace-pool.jpg` (a long slab
 * under a deep frame, timber screens, full-height glass) and
 * `ref-tropical-pavilion-house.jpg` (a deep overhanging roof, glass on every
 * side). Lot 20 m by 28 m, front building line 7 m back.
 */

const bungalowLot = (drive: number): BuildingDesign['lot'] => ({
  width: 20,
  depth: 28,
  patches: [
    { surface: 'lawn', x: -9.6, z: -7, width: 19.2, depth: 6.6 },
    { surface: 'driveway', x: drive, z: -7.2, width: 3.6, depth: 7.2 },
    { surface: 'paving', x: drive > 0 ? -2 : 0.6, z: -7, width: 1.4, depth: 7 },
    { surface: 'bed', x: drive > 0 ? -9.4 : 1.4, z: -2.2, width: 8, depth: 1.4 },
    { surface: 'lawn', x: -9.6, z: -27.6, width: 19.2, depth: 9 },
    { surface: 'bed', x: -9.4, z: -27.4, width: 19, depth: 1.2 },
  ],
  hedges: [
    { x: -9.9, z: -27.8, width: 0.6, depth: 20.6, height: 1.5 },
    { x: 9.3, z: -27.8, width: 0.6, depth: 20.6, height: 1.5 },
  ],
  walls: [],
  trees: [
    { x: drive > 0 ? -7.6 : 7.6, z: -4.6, height: 5.4 },
    { x: drive > 0 ? 6.4 : -6.4, z: -23.4, height: 6 },
  ],
  lights: [
    { x: drive > 0 ? -2.4 : 2.4, z: -2 },
    { x: drive > 0 ? -2.4 : 2.4, z: -5 },
  ],
});

/** A long concrete slab under a deep white frame, timber screens either end. */
export const BUNGALOW_SLAB: BuildingDesign = {
  id: 'bungalow-slab',
  kind: 'family',
  label: 'Bungalow, long slab',
  volumes: [
    {
      id: 'house',
      x: -8.6,
      z: -18,
      width: 17.2,
      depth: 9.6,
      base: 0,
      storeys: ['residential'],
      finish: 'concrete-pale',
      faces: {
        front: {
          typical: [
            { module: 'fins', width: 1.8 },
            { module: 'window-tall', width: 3.2 },
            wall(0.3),
            { module: 'door', width: 1.6, opens: 'home' },
            wall(0.3),
            { module: 'window-tall', width: 3.2 },
            wall(0.3),
            { module: 'window-tall', width: 3.2 },
            { module: 'fins', width: 1.8 },
          ],
        },
        back: {
          typical: [
            { module: 'window-tall', width: 6.4 },
            wall(0.6),
            { module: 'window-tall', width: 6.4 },
          ],
        },
        left: { typical: [wall(2.6), { module: 'window', width: 2.4 }] },
        right: { typical: [{ module: 'window', width: 2.4 }, wall(2.6)] },
      },
      roof: {
        type: 'parapet',
        parapet: 0.35,
        coping: 'render-white',
        frame: { projection: 1.8, band: 0.55, soffit: 'timber-honey', floor: false },
        items: [
          { kind: 'solar', x: -3, z: -13, width: 6, depth: 3.6 },
          { kind: 'ac-unit', x: 5.6, z: -16.8 },
        ],
      },
    },
  ],
  lot: bungalowLot(4.2),
};

/** An L of two wings, white render and ash boards, under thin overhanging roofs. */
export const BUNGALOW_COURT: BuildingDesign = {
  id: 'bungalow-court',
  kind: 'family',
  label: 'Bungalow, courtyard L',
  volumes: [
    {
      id: 'living',
      x: -8.4,
      z: -19.6,
      width: 10.4,
      depth: 8.6,
      base: 0,
      storeys: ['residential'],
      finish: 'render-white',
      faces: {
        front: {
          typical: [
            { module: 'window-box', width: 3 },
            wall(1.2),
            { module: 'window', width: 2.2 },
          ],
        },
        right: { typical: [{ module: 'window-tall', width: 5.6 }] },
        back: {
          typical: [{ module: 'window-tall', width: 4.2 }, wall(1), { module: 'window', width: 2 }],
        },
      },
      roof: {
        type: 'overhang',
        parapet: 0,
        coping: 'render-white',
        overhang: 0.9,
        fascia: 0.3,
        soffit: 'timber-ash',
      },
    },
    {
      id: 'sleeping',
      x: 2.6,
      z: -19.6,
      width: 6,
      depth: 12.4,
      base: 0,
      storeys: ['residential'],
      finish: 'timber-ash',
      faces: {
        front: {
          typical: [
            wall(0.6),
            { module: 'door', width: 1.5, opens: 'home', canopy: true },
            wall(0.4),
            { module: 'window', width: 1.8 },
          ],
        },
        left: {
          typical: [
            { module: 'window-tall', width: 2.6 },
            wall(1.4),
            { module: 'window-tall', width: 2.6 },
          ],
        },
        right: {
          typical: [{ module: 'window', width: 1.6 }, wall(3), { module: 'window', width: 1.6 }],
        },
      },
      roof: { type: 'overhang', parapet: 0, coping: 'metal-black', overhang: 0.7, fascia: 0.22 },
    },
  ],
  lot: {
    ...bungalowLot(-8.8),
    patches: [
      ...bungalowLot(-8.8).patches,
      { surface: 'deck', x: -7.6, z: -10.8, width: 9.8, depth: 3.4 },
    ],
  },
};

/** A glass pavilion under a deep, thick roof that shades a deck all round. */
export const BUNGALOW_PAVILION: BuildingDesign = {
  id: 'bungalow-pavilion',
  kind: 'family',
  label: 'Bungalow, pavilion',
  volumes: [
    {
      id: 'pavilion',
      x: -6.4,
      z: -17.6,
      width: 12.8,
      depth: 8.4,
      base: 0,
      storeys: ['residential'],
      finish: 'stone-pale',
      faces: {
        front: {
          typical: [
            { module: 'window-tall', width: 3.4 },
            { module: 'door', width: 1.8, opens: 'home' },
            { module: 'window-tall', width: 3.4 },
            { module: 'fins', width: 1.6, finish: 'metal-bronze' },
          ],
        },
        back: {
          typical: [
            { module: 'window-tall', width: 4 },
            wall(0.4),
            { module: 'window-tall', width: 4 },
          ],
        },
        left: { typical: [{ module: 'window-tall', width: 5.4 }] },
        right: { typical: [{ module: 'window-tall', width: 5.4 }] },
      },
      roof: {
        type: 'overhang',
        parapet: 0,
        coping: 'concrete-dark',
        overhang: 2.4,
        fascia: 0.55,
        soffit: 'timber-honey',
      },
    },
  ],
  lot: {
    ...bungalowLot(5.4),
    patches: [
      ...bungalowLot(5.4).patches,
      { surface: 'deck', x: -8.6, z: -20, width: 17.2, depth: 12.8 },
    ],
  },
};
