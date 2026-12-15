/**
 * The roommates' own homes, from outside, in Leafy Modern (DECISIONS, 15
 * December 02:00). Tern House keeps its own tower (`tern-house.ts`): it
 * stands on Tower Quay, tall and glassy, not on a leafy street. Each one is sized to the interior it holds, so the
 * doors, floors and the way up line up with the playable rooms:
 *
 * - **Number 4, Fern Close** (`homes/larkhill-duplex.ts`, 12 by 9 m, a home
 *   on each floor): charcoal split-stone ground, a cream box above with a
 *   glass balcony, two front doors side by side, one to each flat, and the
 *   upper flat's stair behind its own door.
 * - **Glasshouse, Fern Close** (`homes/glasshouse.ts`, 14 by 10 m, one
 *   storey): a long low pavilion, ash boards and floor-to-ceiling glass under
 *   a thin overhanging roof, a honey front door.
 * - **Number 14, Market Row** (Flat 3B on its third floor): a six-storey
 *   mansion block, graphite stone ground with the street door, cream boards
 *   above. It stands on CITY's Row: CITY adopts it there; HOMES keeps it in
 *   the look.
 *
 * Learnt from `ref-modern-duplex-row.jpg` and `ref-leafy-suburb-street.jpg`,
 * never copied.
 */

import type { BayDef, BuildingDesign } from '../kit.js';
import { LEAFY_BLOCK } from './leafy.js';

const wall = (width: number): BayDef => ({ module: 'wall', width });

/** Number 4: two flats, one over the other, each with its own front door. */
export const NUMBER_4_HOUSE: BuildingDesign = {
  id: 'number-4',
  kind: 'duplex',
  label: 'Number 4, Fern Close: a flat on each floor',
  volumes: [
    {
      id: 'ground',
      x: -6,
      z: -15,
      width: 12,
      depth: 9,
      base: 0,
      storeys: ['residential'],
      finish: 'stone-charcoal',
      faces: {
        front: {
          typical: [
            { module: 'window-tall', width: 3.4 },
            wall(0.6),
            { module: 'door', width: 1.2, opens: 'home', canopy: true, finish: 'timber-honey' },
            wall(0.4),
            { module: 'door', width: 1.2, opens: 'home', finish: 'timber-ash' },
            wall(0.6),
            { module: 'window', width: 2.4 },
          ],
        },
        left: {
          typical: [{ module: 'window', width: 1.6 }, wall(3), { module: 'window', width: 1.4 }],
        },
        right: {
          typical: [{ module: 'window', width: 1.4 }, wall(3.4), { module: 'window', width: 1.6 }],
        },
        back: {
          typical: [
            { module: 'window-tall', width: 4.4 },
            wall(1.6),
            { module: 'window', width: 2 },
          ],
        },
      },
      roof: { type: 'parapet', parapet: 0.2, coping: 'metal-black' },
    },
    {
      id: 'upper',
      x: -6,
      z: -15,
      width: 12,
      depth: 9,
      base: 3,
      storeys: ['residential'],
      finish: 'cladding-cream',
      faces: {
        front: {
          typical: [
            wall(0.6),
            { module: 'window-box', width: 3.4 },
            wall(1.2),
            { module: 'balcony', width: 3.6 },
            wall(0.6),
          ],
        },
        left: { typical: [wall(2), { module: 'window', width: 1.6 }, wall(2.4)] },
        right: { typical: [wall(2.4), { module: 'window', width: 1.6 }, wall(2)] },
        back: {
          typical: [{ module: 'window', width: 2.2 }, wall(2), { module: 'window', width: 2.2 }],
        },
      },
      roof: {
        type: 'parapet',
        parapet: 0.2,
        coping: 'metal-black',
        items: [{ kind: 'solar', x: -2, z: -11.5, width: 5, depth: 3.5 }],
      },
    },
  ],
  lot: {
    width: 16,
    depth: 24,
    patches: [
      { surface: 'driveway', x: -8, z: -6, width: 3.4, depth: 6 },
      { surface: 'paving', x: -1.2, z: -6, width: 2.6, depth: 6 },
      { surface: 'lawn', x: -4.6, z: -6, width: 3.4, depth: 6 },
      { surface: 'lawn', x: 1.4, z: -6, width: 6.6, depth: 6 },
      { surface: 'lawn', x: -8, z: -24, width: 16, depth: 9 },
    ],
    hedges: [
      { x: -4.4, z: -1.1, width: 3, depth: 0.8, height: 1.1 },
      { x: 1.6, z: -1.1, width: 6.2, depth: 0.8, height: 1.1 },
      { x: 7.5, z: -23.5, width: 0.6, depth: 22, height: 1.6 },
    ],
    walls: [],
    trees: [
      { x: 5, z: -3.4, height: 5.2 },
      { x: -4, z: -20, height: 6.2 },
    ],
    lights: [
      { x: -1.6, z: -2.6 },
      { x: -1.6, z: -5 },
    ],
  },
  /* The upper flat's own stair rises from behind its door. A house: no lift. */
  vertical: {
    stairs: [
      { id: 'stair', volume: 'upper', through: ['ground'], x: 0.4, z: -14.7, faces: 'front' },
    ],
  },
};

/** Glasshouse: one long storey of glass and ash under a thin roof. */
export const GLASSHOUSE_HOUSE: BuildingDesign = {
  id: 'glasshouse',
  kind: 'family',
  label: 'Glasshouse, Fern Close: the glass bungalow',
  volumes: [
    {
      id: 'house',
      x: -7,
      z: -16,
      width: 14,
      depth: 10,
      base: 0,
      storeys: ['residential'],
      finish: 'timber-ash',
      faces: {
        front: {
          typical: [
            { module: 'window-tall', width: 4.2 },
            wall(0.5),
            { module: 'door', width: 1.4, opens: 'home', canopy: true, finish: 'timber-honey' },
            wall(0.5),
            { module: 'window-tall', width: 2.8 },
            wall(0.5),
            { module: 'window-tall', width: 2.8 },
          ],
        },
        left: {
          typical: [{ module: 'window-tall', width: 6 }, wall(1), { module: 'window', width: 1.6 }],
        },
        right: {
          typical: [{ module: 'window', width: 1.4 }, wall(5), { module: 'window', width: 1.4 }],
        },
        back: {
          typical: [{ module: 'window-tall', width: 9 }, wall(1), { module: 'window', width: 2 }],
        },
      },
      roof: { type: 'overhang', parapet: 0.25, coping: 'metal-black', overhang: 0.9 },
    },
  ],
  lot: {
    width: 20,
    depth: 26,
    patches: [
      { surface: 'driveway', x: 5.4, z: -6, width: 4.6, depth: 6 },
      { surface: 'paving', x: -1.5, z: -6, width: 1.6, depth: 6 },
      { surface: 'lawn', x: -10, z: -6, width: 8.5, depth: 6 },
      { surface: 'lawn', x: 0.1, z: -6, width: 5.3, depth: 6 },
      { surface: 'lawn', x: -10, z: -26, width: 20, depth: 10 },
    ],
    hedges: [
      { x: -9.6, z: -1.1, width: 8, depth: 0.8, height: 0.9 },
      { x: 0.3, z: -1.1, width: 4.9, depth: 0.8, height: 0.9 },
      { x: -9.6, z: -25.5, width: 0.6, depth: 24, height: 1.6 },
    ],
    walls: [],
    trees: [
      { x: -7, z: -3.6, height: 5.6 },
      { x: 6, z: -21.5, height: 7 },
      { x: -6, z: -22, height: 6 },
    ],
    lights: [
      { x: -0.7, z: -2.4 },
      { x: -0.7, z: -5 },
    ],
  },
};

const [BLOCK_LOBBY, BLOCK_FLATS] = LEAFY_BLOCK.volumes;
if (BLOCK_LOBBY === undefined || BLOCK_FLATS === undefined) {
  throw new Error('the Leafy block lost its lobby or its flats');
}

/** Number 14: Flat 3B's mansion block on the Row, six storeys, graphite stone under cream boards. */
export const NUMBER_14_EXTERIOR: BuildingDesign = {
  ...LEAFY_BLOCK,
  id: 'number-14',
  label: 'Number 14, Market Row: Flat 3B is on the third floor',
  volumes: [
    { ...BLOCK_LOBBY, finish: 'stone-graphite' },
    { ...BLOCK_FLATS, finish: 'cladding-cream' },
  ],
};
