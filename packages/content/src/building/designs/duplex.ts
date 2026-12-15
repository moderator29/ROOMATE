/**
 * The image-2 duplex, in three variants.
 *
 * Matching `docs/refs/benchmark/2026-12-14-high-gen/ref-modern-duplex-street.jpg`:
 * a charcoal split-stone ground floor with a recessed door; a cream-board
 * upper storey that cantilevers forward and sideways over it, with a deep
 * dark picture-frame window; a flat roof edged by a thin dark coping; a
 * garage whose roof is a terrace behind a glass balustrade; clipped hedges,
 * a lawn, a pale concrete driveway with saw-cut joints, a slab path, a young
 * staked tree. Each variant is its own design, not a repaint: the neighbour
 * rule in `docs/design/STREETS.md` §5.2 asks for different families side by
 * side.
 *
 * Lot 15 m by 26 m. Front building line 6 m behind the pavement.
 */

import type { BayDef, BuildingDesign } from '../kit.js';

const wall = (width: number): BayDef => ({ module: 'wall', width });

/**
 * Variant A, "Stack": the nearest house in image 2. Garage on the right with
 * a terrace over it, the upper box cantilevered 1.5 m over the front door.
 */
export const DUPLEX_STACK: BuildingDesign = {
  id: 'duplex-stack',
  kind: 'duplex',
  label: 'Duplex, stack',
  volumes: [
    {
      id: 'ground',
      x: -5.5,
      z: -17,
      width: 8,
      depth: 11,
      base: 0,
      storeys: ['residential'],
      finish: 'stone-charcoal',
      faces: {
        front: {
          typical: [
            { module: 'window-tall', width: 3.0 },
            wall(0.6),
            { module: 'door', width: 1.6, opens: 'home' },
            wall(0.3),
            { module: 'window', width: 2.2 },
          ],
        },
        left: {
          typical: [{ module: 'window', width: 1.8 }, wall(3), { module: 'window', width: 1.2 }],
        },
        back: { typical: [{ module: 'window-tall', width: 5.4 }] },
      },
      roof: { type: 'parapet', parapet: 0.45, coping: 'metal-black' },
    },
    {
      id: 'garage',
      x: 2.5,
      z: -12.5,
      width: 4.2,
      depth: 7,
      base: 0,
      storeys: ['residential'],
      finish: 'stone-charcoal',
      faces: { front: { typical: [{ module: 'garage', width: 3.3 }] } },
      roof: {
        type: 'terrace',
        parapet: 0.45,
        coping: 'metal-black',
        balustrade: ['front', 'right'],
        /* The roof over the garage is the first floor's terrace: planted, with a lounger. */
        items: [
          { kind: 'planter', x: 6.1, z: -9.4, width: 0.6, depth: 5 },
          { kind: 'lounger', x: 4.1, z: -8.2, count: 1 },
        ],
      },
    },
    {
      id: 'upper',
      x: -6.5,
      z: -17.5,
      width: 9.2,
      depth: 13,
      base: 3,
      storeys: ['residential'],
      finish: 'cladding-cream',
      faces: {
        front: {
          typical: [
            wall(0.7),
            { module: 'window-box', width: 3.4 },
            wall(1.6),
            { module: 'window', width: 1.6 },
          ],
        },
        right: {
          typical: [
            { module: 'window-tall', width: 2.4 },
            wall(4),
            { module: 'window', width: 1.4 },
          ],
        },
        left: {
          typical: [{ module: 'window', width: 2.4 }, wall(3.5), { module: 'window', width: 1.2 }],
        },
        back: {
          typical: [
            { module: 'window', width: 2.2 },
            wall(1.2),
            { module: 'window-tall', width: 3.2 },
          ],
        },
      },
      roof: {
        type: 'parapet',
        parapet: 0.15,
        coping: 'metal-black',
        items: [
          { kind: 'ac-unit', x: 1.4, z: -15.6 },
          { kind: 'skylight', x: -3.5, z: -10 },
          { kind: 'vent', x: -0.5, z: -14 },
        ],
      },
    },
  ],
  lot: {
    width: 15,
    depth: 26,
    patches: [
      { surface: 'lawn', x: -7.5, z: -6, width: 5.6, depth: 6 },
      { surface: 'paving', x: -1.9, z: -6, width: 1.4, depth: 6 },
      { surface: 'lawn', x: -0.5, z: -6, width: 3.1, depth: 6 },
      { surface: 'driveway', x: 2.6, z: -6.4, width: 4.1, depth: 6.4 },
      { surface: 'lawn', x: 6.7, z: -6, width: 0.8, depth: 6 },
      { surface: 'lawn', x: -7.5, z: -26, width: 15, depth: 8.2 },
    ],
    hedges: [
      { x: -7.4, z: -1.1, width: 5.3, depth: 0.8, height: 1.15 },
      { x: -0.3, z: -1.1, width: 2.7, depth: 0.8, height: 1.15 },
      { x: -7.5, z: -25.5, width: 0.7, depth: 24, height: 1.7 },
      { x: 6.9, z: -25.5, width: 0.6, depth: 13, height: 1.7 },
    ],
    walls: [
      { x: 6.75, z: -6, width: 0.35, depth: 5.9, height: 0.55, finish: 'concrete-pale' },
      { x: -2.6, z: -0.9, width: 0.5, depth: 0.5, height: 1.25, finish: 'stone-charcoal' },
    ],
    trees: [
      { x: -5.4, z: -3.4, height: 5.2 },
      { x: 4.5, z: -22, height: 6 },
    ],
    lights: [
      { x: -2.2, z: -2.6 },
      { x: -2.2, z: -5.2 },
      { x: 2.3, z: -1.5 },
    ],
  },
  /* A dog-leg stair from the ground floor up into the upper box. A house: no lift. */
  vertical: {
    stairs: [
      { id: 'stair', volume: 'upper', through: ['ground'], x: -5.2, z: -16.7, faces: 'front' },
    ],
  },
};

/**
 * Variant B, "Split": mirrored, a double garage on the left under a terrace,
 * timber-look boards on the upper storey, a glass balcony on the front.
 */
export const DUPLEX_SPLIT: BuildingDesign = {
  id: 'duplex-split',
  kind: 'duplex',
  label: 'Duplex, split',
  volumes: [
    {
      id: 'garage',
      x: -7,
      z: -12.6,
      width: 6.2,
      depth: 6.4,
      base: 0,
      storeys: ['residential'],
      finish: 'stone-graphite',
      faces: { front: { typical: [{ module: 'garage', width: 5.6 }] } },
      roof: {
        type: 'terrace',
        parapet: 0.45,
        coping: 'metal-black',
        balustrade: ['front', 'left'],
        items: [
          { kind: 'planter', x: -6.4, z: -9.4, width: 0.6, depth: 5 },
          { kind: 'lounger', x: -3.4, z: -8.4, count: 2 },
        ],
      },
    },
    {
      id: 'ground',
      x: -0.8,
      z: -17,
      width: 7.3,
      depth: 11,
      base: 0,
      storeys: ['residential'],
      finish: 'stone-graphite',
      faces: {
        front: {
          typical: [
            { module: 'door', width: 1.5, opens: 'home', canopy: true },
            wall(0.5),
            { module: 'window-tall', width: 4.6 },
          ],
        },
        right: {
          typical: [{ module: 'window', width: 2.0 }, wall(3.4), { module: 'window', width: 1.6 }],
        },
        back: { typical: [{ module: 'window-tall', width: 5.2 }] },
      },
      roof: { type: 'parapet', parapet: 0.45, coping: 'metal-black' },
    },
    {
      id: 'upper',
      x: -1.4,
      z: -17,
      width: 8.4,
      depth: 11.6,
      base: 3,
      storeys: ['residential'],
      finish: 'timber-honey',
      faces: {
        front: {
          typical: [{ module: 'window', width: 2.2 }, wall(0.5), { module: 'balcony', width: 3.8 }],
        },
        left: {
          typical: [
            { module: 'window-tall', width: 2.2 },
            wall(2.6),
            { module: 'window', width: 1.6 },
          ],
          finish: 'cladding-cream',
        },
        right: {
          typical: [{ module: 'window', width: 1.8 }, wall(4), { module: 'window', width: 1.6 }],
        },
        back: {
          typical: [{ module: 'window', width: 2.0 }, wall(1.4), { module: 'window', width: 2.0 }],
        },
      },
      roof: {
        type: 'parapet',
        parapet: 0.15,
        coping: 'metal-black',
        items: [
          { kind: 'solar', x: 2.6, z: -12.5, width: 4.6, depth: 5 },
          { kind: 'ac-unit', x: -0.2, z: -15.8 },
        ],
      },
    },
  ],
  lot: {
    width: 15,
    depth: 26,
    patches: [
      { surface: 'driveway', x: -6.9, z: -6.2, width: 6, depth: 6.2 },
      { surface: 'paving', x: -0.7, z: -6, width: 1.3, depth: 6 },
      { surface: 'lawn', x: 0.6, z: -6, width: 6.9, depth: 6 },
      { surface: 'lawn', x: -7.5, z: -26, width: 15, depth: 8.6 },
      { surface: 'deck', x: -0.6, z: -20.5, width: 7, depth: 3.4 },
    ],
    hedges: [
      { x: 0.8, z: -1.1, width: 6.6, depth: 0.8, height: 1.1 },
      { x: 7.0, z: -25.5, width: 0.5, depth: 24, height: 1.6 },
    ],
    walls: [{ x: -7.4, z: -6.2, width: 0.3, depth: 6.1, height: 0.5, finish: 'stone-graphite' }],
    trees: [{ x: 4.6, z: -3.6, height: 5.6 }],
    lights: [
      { x: 0.8, z: -2.5 },
      { x: 0.8, z: -5 },
    ],
  },
  /* A dog-leg stair from the ground floor up into the upper box. A house: no lift. */
  vertical: {
    stairs: [
      { id: 'stair', volume: 'upper', through: ['ground'], x: 3.2, z: -16.7, faces: 'front' },
    ],
  },
};

/**
 * Variant C, "Corner": the upper storey runs right over a single garage, a
 * recessed glass loggia in the cladding, white boards over charcoal stone.
 */
export const DUPLEX_CORNER: BuildingDesign = {
  id: 'duplex-corner',
  kind: 'duplex',
  label: 'Duplex, corner',
  volumes: [
    {
      id: 'ground',
      x: -5.5,
      z: -16.5,
      width: 8.2,
      depth: 10.5,
      base: 0,
      storeys: ['residential'],
      finish: 'stone-charcoal',
      faces: {
        front: {
          typical: [
            { module: 'window-tall', width: 3.8 },
            wall(0.8),
            { module: 'door', width: 1.4, opens: 'home' },
          ],
        },
        left: {
          typical: [{ module: 'window', width: 2.4 }, wall(3), { module: 'window', width: 1.4 }],
        },
        back: { typical: [{ module: 'window-tall', width: 6 }] },
      },
      roof: { type: 'parapet', parapet: 0.45, coping: 'metal-black' },
    },
    {
      id: 'garage',
      x: 2.7,
      z: -13,
      width: 3.8,
      depth: 6.8,
      base: 0,
      storeys: ['residential'],
      finish: 'stone-charcoal',
      faces: { front: { typical: [{ module: 'garage', width: 3.2 }] } },
      roof: { type: 'parapet', parapet: 0.45, coping: 'metal-black' },
    },
    {
      id: 'upper',
      x: -5.8,
      z: -16.5,
      width: 12.6,
      depth: 11.4,
      base: 3,
      storeys: ['residential'],
      finish: 'cladding-white',
      faces: {
        front: {
          typical: [
            { module: 'window-box', width: 3.0 },
            wall(1.4),
            { module: 'loggia', width: 3.6 },
            wall(1.2),
            { module: 'window', width: 2.0 },
          ],
        },
        left: {
          typical: [{ module: 'window', width: 2.2 }, wall(4), { module: 'window', width: 1.4 }],
        },
        right: {
          typical: [{ module: 'window', width: 1.6 }, wall(4.5), { module: 'window', width: 1.6 }],
        },
        back: {
          typical: [
            { module: 'window-tall', width: 3.6 },
            wall(2),
            { module: 'window', width: 2.2 },
          ],
        },
      },
      roof: {
        type: 'parapet',
        parapet: 0.15,
        coping: 'metal-black',
        items: [
          { kind: 'ac-unit', x: 4.6, z: -14.8 },
          { kind: 'ac-unit', x: 3.2, z: -14.8 },
          { kind: 'skylight', x: -2.5, z: -10.5 },
        ],
      },
    },
  ],
  lot: {
    width: 15,
    depth: 26,
    patches: [
      { surface: 'lawn', x: -7.5, z: -6, width: 7.7, depth: 6 },
      { surface: 'paving', x: 0.2, z: -6, width: 1.4, depth: 6 },
      { surface: 'lawn', x: 1.6, z: -6, width: 1.2, depth: 6 },
      { surface: 'driveway', x: 2.8, z: -6.2, width: 3.6, depth: 6.2 },
      { surface: 'lawn', x: 6.4, z: -6, width: 1.1, depth: 6 },
      { surface: 'lawn', x: -7.5, z: -26, width: 15, depth: 9.5 },
    ],
    hedges: [
      { x: -7.4, z: -1.1, width: 7.4, depth: 0.8, height: 1.2 },
      { x: 6.5, z: -6, width: 0.9, depth: 5.9, height: 1.2 },
      { x: -7.5, z: -25.5, width: 0.6, depth: 24, height: 1.6 },
    ],
    walls: [{ x: 1.7, z: -1.6, width: 0.9, depth: 0.6, height: 1.1, finish: 'concrete-pale' }],
    trees: [{ x: -4.2, z: -3.2, height: 4.8 }],
    lights: [
      { x: 0, z: -2.4 },
      { x: 0, z: -4.8 },
    ],
  },
  /* A dog-leg stair from the ground floor up into the upper box. A house: no lift. */
  vertical: {
    stairs: [
      { id: 'stair', volume: 'upper', through: ['ground'], x: -5.2, z: -16.2, faces: 'front' },
    ],
  },
};
