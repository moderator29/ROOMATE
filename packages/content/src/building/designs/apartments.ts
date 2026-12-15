/**
 * The high-rise apartment development, with the penthouse at its top.
 *
 * Matching `docs/refs/benchmark/2026-12-14-architecture-interiors/ref-tower-podium-skybridge.jpg`
 * and `ref-residential-tower-boulevard.jpg`: a two-storey podium of shops
 * and a double-height lobby in pale stone; on its roof an amenity deck (a
 * pool, a pergola, planters and loungers, `ref-rooftop-pool-amphitheatre.jpg`);
 * the tower rising from it in pale concrete with a white slab edge at every
 * floor and balconies stacked in columns; and, from
 * `ref-penthouse-cutaway-pool.jpg` and `ref-tower-lobby-rooftop-pool.jpg`,
 * a glass penthouse set back on the roof under a deep frame, its own pool on
 * the terrace in front of it, the city all round.
 *
 * Lot 52 m by 48 m. The podium sits 6 m back behind a plaza.
 */

import { bays, type BayDef, type BuildingDesign } from '../kit.js';

const wall = (width: number): BayDef => ({ module: 'wall', width });
const balcony: BayDef = { module: 'balcony', width: 3.4 };
const tall: BayDef = { module: 'window-tall', width: 2.4 };
const window: BayDef = { module: 'window', width: 1.8 };
const curtain: BayDef = { module: 'curtain', width: 1.6 };

/** Storeys of flats in the shaft. */
const FLATS = 22;

export const APARTMENT_TOWER: BuildingDesign = {
  id: 'apartment-tower',
  kind: 'tower',
  label: 'Apartment tower with penthouse',
  volumes: [
    {
      id: 'podium',
      x: -24,
      z: -42,
      width: 48,
      depth: 36,
      base: 0,
      storeys: ['lobby', 'shop'],
      finish: 'stone-pale',
      faces: {
        front: {
          ground: [
            { module: 'shopfront', width: 9, opens: 'shop-1' },
            wall(0.8),
            { module: 'shopfront', width: 9, opens: 'shop-2' },
            wall(1.2),
            { module: 'shopfront', width: 10, opens: 'lobby' },
            wall(1.2),
            { module: 'shopfront', width: 9, opens: 'shop-3' },
          ],
          typical: bays(26, curtain),
        },
        left: {
          ground: [{ module: 'shopfront', width: 8, opens: 'shop-1' }, wall(20)],
          typical: bays(18, curtain),
        },
        right: {
          ground: [
            wall(14),
            { module: 'door', width: 1.6, opens: 'service' },
            wall(4),
            { module: 'garage', width: 5.4 },
          ],
          typical: bays(18, curtain),
        },
        back: { typical: [wall(4), ...bays(8, window)] },
      },
      roof: {
        type: 'terrace',
        parapet: 0.3,
        coping: 'metal-black',
        balustrade: ['front', 'left', 'right'],
        items: [
          { kind: 'pool', x: -13, z: -13, width: 14, depth: 5 },
          { kind: 'lounger', x: -13, z: -9.2, count: 6 },
          { kind: 'pergola', x: 14.5, z: -12, width: 8, depth: 4.6 },
          { kind: 'planter', x: -14, z: -7.4, width: 12, depth: 0.9 },
          { kind: 'planter', x: 14, z: -7.4, width: 12, depth: 0.9 },
          { kind: 'planter', x: -21.5, z: -24, width: 1.2, depth: 14 },
          { kind: 'planter', x: 21.5, z: -24, width: 1.2, depth: 14 },
          { kind: 'plant', x: 0, z: -40, width: 8, depth: 2.4 },
        ],
      },
      slabEdge: 'metal-black',
    },
    {
      id: 'shaft',
      x: -12,
      z: -36,
      width: 24,
      depth: 20,
      base: 9,
      storeys: Array.from({ length: FLATS }, () => 'residential' as const),
      finish: 'concrete-pale',
      faces: {
        front: {
          typical: [balcony, tall, wall(0.8), tall, balcony, tall, wall(0.8), tall, balcony],
        },
        back: {
          typical: [tall, window, wall(1), tall, window, wall(1), tall, window, wall(1), tall],
        },
        left: { typical: [balcony, tall, wall(1), tall, window, tall] },
        right: { typical: [tall, window, tall, wall(1), tall, balcony] },
      },
      roof: {
        type: 'terrace',
        parapet: 0.3,
        coping: 'metal-black',
        balustrade: ['front', 'left', 'right', 'back'],
        items: [
          /* The penthouse's own pool on the terrace in front of it. */
          { kind: 'pool', x: -3, z: -18.6, width: 13, depth: 3.4 },
          { kind: 'lounger', x: 7.6, z: -18.4, count: 2 },
          { kind: 'planter', x: -10.6, z: -26, width: 1, depth: 10 },
          { kind: 'planter', x: 10.6, z: -26, width: 1, depth: 10 },
        ],
      },
      slabEdge: 'render-white',
    },
    {
      id: 'penthouse',
      x: -9.5,
      z: -34,
      width: 19,
      depth: 12.6,
      base: 9 + FLATS * 3,
      storeys: ['lobby', 'residential'],
      finish: 'render-white',
      faces: {
        front: { typical: bays(10, { module: 'curtain', width: 1.7 }) },
        left: { typical: bays(6, { module: 'curtain', width: 1.6 }) },
        right: {
          typical: [
            { module: 'door', width: 1.2, opens: 'penthouse' },
            wall(1),
            ...bays(5, { module: 'curtain', width: 1.6 }),
          ],
        },
        back: {
          typical: [
            wall(3),
            { module: 'window', width: 2 },
            wall(3),
            { module: 'window', width: 2 },
          ],
        },
      },
      roof: {
        type: 'parapet',
        parapet: 0.5,
        coping: 'metal-black',
        frame: { projection: 2.6, band: 1.1, soffit: 'timber-honey', floor: false },
        items: [
          { kind: 'lift-overrun', x: 5, z: -30, width: 3.2, depth: 4, height: 3.4 },
          { kind: 'plant', x: -4, z: -30, width: 5, depth: 2.4 },
          { kind: 'antenna', x: 7.6, z: -24, height: 9 },
          { kind: 'cradle', x: -7.8, z: -23 },
        ],
      },
    },
  ],
  /*
   * Three lifts from the podium lobby to every flat floor and a fourth, the
   * penthouse's own, to its private lobby; a stair core beside them.
   */
  vertical: {
    lifts: [
      {
        id: 'residents',
        volume: 'shaft',
        through: ['podium'],
        x: -2.6,
        z: -24,
        faces: 'front',
        cars: 3,
        finish: 'stone-pale',
      },
      {
        id: 'penthouse',
        volume: 'penthouse',
        through: ['podium', 'shaft'],
        x: 6.4,
        z: -24,
        faces: 'front',
        cars: 1,
        finish: 'timber-honey',
      },
    ],
    /* One stair from the lobby to the penthouse: the way down when the lifts are off. */
    stairs: [
      {
        id: 'stair',
        volume: 'penthouse',
        through: ['podium', 'shaft'],
        x: -9.2,
        z: -31.4,
        faces: 'front',
      },
    ],
    lobby: {
      volume: 'podium',
      zone: 'tower-lobby',
      floor: 'terrazzo',
      desk: { x: -11, z: -15, faces: 'front' },
      gates: { x: 2, z: -17.5, count: 4 },
      seats: [{ x: 13, z: -12 }],
      totem: { x: -3.5, z: -8.4 },
    },
  },
  lot: {
    width: 52,
    depth: 48,
    patches: [
      { surface: 'paving', x: -26, z: -6, width: 52, depth: 6 },
      { surface: 'bed', x: -25, z: -5, width: 7, depth: 2.2 },
      { surface: 'bed', x: 18, z: -5, width: 7, depth: 2.2 },
      { surface: 'driveway', x: 19.5, z: -48, width: 6, depth: 6 },
      { surface: 'bed', x: -26, z: -48, width: 52, depth: 1.6 },
    ],
    hedges: [],
    walls: [],
    trees: [
      { x: -20, z: -2.6, height: 7 },
      { x: -8, z: -2.6, height: 7 },
      { x: 20, z: -2.6, height: 7 },
    ],
    lights: [
      { x: -14, z: -1 },
      { x: -2, z: -1 },
      { x: 10, z: -1 },
    ],
  },
};
