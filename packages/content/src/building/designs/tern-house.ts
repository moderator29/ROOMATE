/**
 * Tern House, on Tower Quay: the first tower built whole on the shared
 * vertical kit (docs/LANES.md, "Every building works").
 *
 * A slender residential tower of seventeen floors of flats over a lobby, in
 * pale concrete behind bronze fins, with stacked glass balconies on the
 * quay side. The front door sits under a lit canopy; behind it a working
 * lobby (reception, gates, seating, a directory totem) behind clear glass,
 * a bank of two lifts serving every floor, and a stair core beside them.
 * Studio 12A (Lane 26) is on the twelfth floor: `TERN_HOUSE_STUDIO_FLOOR`.
 *
 * Matching `docs/refs/benchmark/2026-12-14-architecture-interiors/ref-residential-tower-boulevard.jpg`
 * for the tower and `docs/refs/benchmark/2026-12-14-high-gen/ref-modern-duplex-street.jpg`
 * for its materials: pale concrete, black frames, warm bronze, real glass.
 *
 * Lot 28 m by 36 m. The tower stands 14 m back behind a planted forecourt.
 */

import { bays, type BayDef, type BuildingDesign } from '../kit.js';

const wall = (width: number): BayDef => ({ module: 'wall', width });
const fins: BayDef = { module: 'fins', width: 1.2, finish: 'metal-bronze' };
const tall: BayDef = { module: 'window-tall', width: 2.2 };
const balcony: BayDef = { module: 'balcony', width: 3.2 };
const window: BayDef = { module: 'window', width: 1.8 };

/** Floors of flats above the lobby. */
const FLATS = 17;

/** The floor Studio 12A is on, counted from the ground floor as 0: a lift stop. */
export const TERN_HOUSE_STUDIO_FLOOR = 12;

export const TERN_HOUSE: BuildingDesign = {
  id: 'tern-house',
  kind: 'tower',
  label: 'Tern House, Tower Quay',
  volumes: [
    {
      id: 'tower',
      x: -10,
      z: -32,
      width: 20,
      depth: 18,
      base: 0,
      storeys: ['lobby', ...Array.from({ length: FLATS }, () => 'residential' as const)],
      finish: 'concrete-pale',
      faces: {
        front: {
          finish: 'concrete-pale',
          ground: [
            wall(1.2),
            ...bays(3, { module: 'curtain', width: 1.7 }),
            { module: 'door', width: 2.4, opens: 'tern-house', canopy: true },
            ...bays(5, { module: 'curtain', width: 1.7 }),
            wall(1.2),
          ],
          typical: [fins, tall, balcony, tall, fins, tall, balcony, tall, fins],
        },
        back: { typical: [tall, window, wall(0.8), tall, fins, tall, wall(0.8), window, tall] },
        left: { typical: [fins, balcony, tall, window, tall, fins] },
        right: {
          ground: [wall(5), { module: 'door', width: 1.6, opens: 'service' }, wall(10)],
          typical: [fins, tall, window, tall, balcony, fins],
        },
      },
      roof: {
        type: 'terrace',
        parapet: 0.4,
        coping: 'metal-black',
        balustrade: ['front', 'left', 'right', 'back'],
        items: [
          { kind: 'lift-overrun', x: -1.2, z: -23, width: 5.2, depth: 3, height: 3.2 },
          { kind: 'pergola', x: -5.5, z: -17.6, width: 7, depth: 3.6 },
          { kind: 'lounger', x: 5, z: -17, count: 3 },
          { kind: 'planter', x: 0, z: -15, width: 18, depth: 0.8 },
          { kind: 'planter', x: -9.2, z: -25, width: 0.8, depth: 12 },
          { kind: 'plant', x: 5, z: -29, width: 6, depth: 2.4 },
          { kind: 'cradle', x: -7, z: -30 },
        ],
      },
      slabEdge: 'render-white',
    },
  ],
  vertical: {
    lifts: [
      {
        id: 'residents',
        volume: 'tower',
        x: -1.2,
        z: -22,
        faces: 'front',
        cars: 2,
        finish: 'stone-pale',
      },
    ],
    stairs: [{ id: 'stair', volume: 'tower', x: 3, z: -27.5, faces: 'front' }],
    lobby: {
      volume: 'tower',
      zone: 'tower-lobby',
      floor: 'terrazzo',
      desk: { x: -6.4, z: -17.6, faces: 'front' },
      gates: { x: -1.2, z: -19.4, count: 3 },
      seats: [{ x: 6, z: -17 }],
      totem: { x: -8.2, z: -14.9 },
    },
  },
  lot: {
    width: 28,
    depth: 36,
    patches: [
      { surface: 'paving', x: -14, z: -14, width: 28, depth: 14 },
      { surface: 'bed', x: -13, z: -12.5, width: 8, depth: 3 },
      { surface: 'bed', x: 5, z: -12.5, width: 8, depth: 3 },
      { surface: 'bed', x: -13, z: -6, width: 9, depth: 2.4 },
      { surface: 'bed', x: 4, z: -6, width: 9, depth: 2.4 },
      { surface: 'paving', x: -14, z: -36, width: 28, depth: 4 },
    ],
    hedges: [],
    walls: [],
    trees: [
      { x: -9, z: -4.8, height: 7.5 },
      { x: 9, z: -4.8, height: 7 },
      { x: -11, z: -11, height: 6 },
      { x: 11, z: -11, height: 6.4 },
    ],
    lights: [
      { x: -2.2, z: -9 },
      { x: 2.2, z: -9 },
      { x: -2.2, z: -4 },
      { x: 2.2, z: -4 },
    ],
  },
};
