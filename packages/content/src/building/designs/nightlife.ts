/**
 * Nightlife facades for Lane 13's quarter.
 *
 * Matching `docs/refs/benchmark/2026-12-14-next-gen/ref-nightlife-boulevard-neon-facades.jpg`:
 * by day an ordinary stone or glass block over bars; by night every slab
 * edge is a band of light and the cornice is lit, so the street reads as
 * storeys of colour. The ground floor is shopfront slots, so Lane 13's
 * venues and Lane 11's brands dress the frontage without touching the kit.
 * Lot 24 m by 18 m, built to the pavement.
 */

import { bays, type BayDef, type BuildingDesign, type FinishId } from '../kit.js';

const wall = (width: number): BayDef => ({ module: 'wall', width });

function nightBlock(
  id: string,
  label: string,
  finish: FinishId,
  band: FinishId,
  cornice: FinishId,
  glazed: boolean,
): BuildingDesign {
  const upper: readonly BayDef[] = glazed
    ? bays(13, { module: 'curtain', width: 1.7 })
    : [
        wall(0.6),
        ...bays(5, { module: 'window-tall', width: 2.6 }).flatMap((bay) => [bay, wall(1.1)]),
      ];
  return {
    id,
    kind: 'block',
    label,
    volumes: [
      {
        id: 'block',
        x: -12,
        z: -17,
        width: 24,
        depth: 16,
        base: 0,
        storeys: ['shop', 'residential', 'residential', 'residential', 'residential'],
        finish,
        faces: {
          front: {
            ground: [
              { module: 'shopfront', width: 7.4, opens: `${id}-venue-1` },
              wall(0.6),
              { module: 'door', width: 1.4, opens: `${id}-upstairs` },
              wall(0.6),
              { module: 'shopfront', width: 12, opens: `${id}-venue-2` },
            ],
            typical: upper,
          },
          left: {
            typical: [{ module: 'window', width: 1.8 }, wall(6), { module: 'window', width: 1.8 }],
          },
          right: {
            typical: [{ module: 'window', width: 1.8 }, wall(6), { module: 'window', width: 1.8 }],
          },
        },
        roof: {
          type: 'parapet',
          parapet: 0.9,
          coping: cornice,
          items: [
            { kind: 'plant', x: -4, z: -12, width: 4, depth: 2.2 },
            { kind: 'ac-unit', x: 5, z: -14, count: 3 },
          ],
        },
        slabEdge: band,
      },
    ],
    /*
     * Four floors of flats over the venues: the upstairs door opens onto a
     * stair and a one-car lift to every floor (HOMES audit, 15 December).
     */
    vertical: {
      stairs: [{ id: 'stair', volume: 'block', x: -3.8, z: -6.9, faces: 'front' }],
      lifts: [
        {
          id: 'lift',
          volume: 'block',
          x: 1,
          z: -4,
          faces: 'front',
          cars: 1,
          finish: 'metal-black',
        },
      ],
    },
    lot: {
      width: 24,
      depth: 18,
      patches: [{ surface: 'paving', x: -12, z: -1, width: 24, depth: 1 }],
      hedges: [],
      walls: [],
      trees: [],
      lights: [],
    },
  };
}

export const NIGHT_STONE = nightBlock(
  'night-stone',
  'Nightlife block, stone',
  'stone-graphite',
  'neon-violet',
  'neon-amber',
  false,
);
export const NIGHT_GLASS = nightBlock(
  'night-glass',
  'Nightlife block, glass',
  'cladding-graphite',
  'neon-cyan',
  'neon-rose',
  true,
);
export const NIGHT_PALE = nightBlock(
  'night-pale',
  'Nightlife block, pale',
  'stone-pale',
  'neon-amber',
  'neon-violet',
  false,
);
