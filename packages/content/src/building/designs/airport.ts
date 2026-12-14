/**
 * The airport: the terminal and the control tower.
 *
 * Matching `docs/refs/benchmark/2026-12-14-next-gen/ref-airport-terminal-monorail-viaduct.jpg`
 * (a long hall under one vaulted metal roof that overhangs its glazed gable
 * end, glass walls on three storeys, a band of glazing along the crown) and
 * `ref-airport-tower-terminal-rail-carpark.jpg` (a pale round control tower
 * on a podium with a band of glass, a flared cab of outward-leaning glass).
 * The car parks beside them are the kit's `car-park`. Lane 1 builds the
 * inside (check-in, security, gates) on the floor shells; Lane 14 brings the
 * rail link to the landside face.
 *
 * Terminal lot 70 m by 150 m, the hall 20 m behind a forecourt drop-off.
 */

import { bays, type BayDef, type BuildingDesign } from '../kit.js';

const wall = (width: number): BayDef => ({ module: 'wall', width });
const pane: BayDef = { module: 'curtain', width: 2.4 };

export const AIRPORT_TERMINAL: BuildingDesign = {
  id: 'airport-terminal',
  kind: 'civic',
  label: 'Airport terminal',
  volumes: [
    {
      id: 'hall',
      x: -22,
      z: -140,
      width: 44,
      depth: 120,
      base: 0,
      storeys: ['lobby', 'lobby', 'office'],
      finish: 'metal-pale',
      faces: {
        front: {
          ground: [
            ...bays(3, pane),
            { module: 'door', width: 2.4, opens: 'departures', canopy: true },
            ...bays(3, pane),
            { module: 'door', width: 2.4, opens: 'departures' },
            ...bays(3, pane),
            { module: 'door', width: 2.4, opens: 'arrivals' },
            ...bays(3, pane),
          ],
          typical: bays(17, pane),
        },
        left: {
          ground: [
            ...bays(10, pane),
            { module: 'door', width: 2.4, opens: 'rail-link' },
            ...bays(10, pane),
            wall(2),
          ],
          typical: bays(46, pane),
        },
        right: { ground: [wall(30), ...bays(20, pane), wall(30)], typical: bays(46, pane) },
        back: { typical: bays(17, pane) },
      },
      roof: {
        type: 'vault',
        parapet: 0,
        coping: 'metal-black',
        vault: { rise: 9, eaves: 4, canopy: 14, glazed: 0.16 },
      },
      slabEdge: 'metal-graphite',
    },
  ],
  /*
   * The hall is two open levels: arrivals on the ground, departures above.
   * Two pairs of escalators and a glass lift bank link them in the middle
   * of the hall, with stairs at the ends. Lane 1 fits out the rest.
   */
  vertical: {
    escalators: [
      { id: 'esc-west', volume: 'hall', x: -9, z: -66, faces: 'back', from: 0, pair: true },
      { id: 'esc-east', volume: 'hall', x: 6, z: -66, faces: 'back', from: 0, pair: true },
    ],
    lifts: [
      {
        id: 'glass',
        volume: 'hall',
        x: 0,
        z: -96,
        faces: 'front',
        cars: 2,
        glazed: true,
        stops: [0, 1],
        finish: 'metal-pale',
      },
    ],
    stairs: [
      { id: 'stair-south', volume: 'hall', x: -20, z: -46, faces: 'front', to: 1, open: true },
      { id: 'stair-north', volume: 'hall', x: 17, z: -130, faces: 'back', to: 1, open: true },
    ],
    lobby: {
      volume: 'hall',
      zone: 'mall-atrium',
      levels: [0, 1],
      floor: 'terrazzo',
      desk: { x: 14, z: -40, faces: 'front' },
      seats: [
        { x: -14, z: -84 },
        { x: 14, z: -84 },
        { x: -14, z: -110 },
        { x: 14, z: -110 },
      ],
      totem: { x: -6, z: -28 },
    },
  },
  lot: {
    width: 70,
    depth: 150,
    patches: [
      /* The forecourt: a drop-off lane, a planted island, the pavement to the doors. */
      { surface: 'driveway', x: -35, z: -12, width: 70, depth: 8 },
      { surface: 'paving', x: -35, z: -20, width: 70, depth: 8 },
      { surface: 'bed', x: -30, z: -3.6, width: 60, depth: 2.6 },
      { surface: 'paving', x: -35, z: -1, width: 70, depth: 1 },
    ],
    hedges: [],
    walls: [
      /* Bollards along the kerb of the drop-off lane. */
      {
        x: -33,
        z: -12.6,
        width: 66,
        depth: 0.25,
        height: 0.9,
        finish: 'metal-graphite',
        piers: 3,
        pierFinish: 'metal-graphite',
      },
    ],
    trees: [
      { x: -24, z: -2.3, height: 7 },
      { x: -8, z: -2.3, height: 7 },
      { x: 8, z: -2.3, height: 7 },
      { x: 24, z: -2.3, height: 7 },
    ],
    lights: [
      { x: -30, z: -16 },
      { x: -10, z: -16 },
      { x: 10, z: -16 },
      { x: 30, z: -16 },
    ],
  },
};

export const CONTROL_TOWER: BuildingDesign = {
  id: 'control-tower',
  kind: 'civic',
  label: 'Airport control tower',
  volumes: [
    {
      id: 'base',
      x: -14,
      z: -34,
      width: 28,
      depth: 10,
      base: 0,
      storeys: ['office', 'office'],
      finish: 'concrete-pale',
      faces: {
        front: { typical: bays(10, { module: 'curtain', width: 2.4 }) },
        left: {
          typical: [
            { module: 'door', width: 1.6, opens: 'tower' },
            wall(1),
            { module: 'window', width: 2.4 },
          ],
        },
        back: { typical: bays(6, { module: 'window', width: 2.2 }) },
      },
      roof: {
        type: 'parapet',
        parapet: 0.6,
        coping: 'metal-black',
        items: [{ kind: 'plant', x: -8, z: -30, width: 5, depth: 2.4 }],
      },
      slabEdge: 'render-white',
    },
  ],
  masts: [
    {
      x: 0,
      z: -12.5,
      height: 52,
      shaftRadius: 3.2,
      cabRadius: 7,
      cabHeight: 4.4,
      finish: 'concrete-pale',
      podium: { radius: 10.5, height: 7 },
    },
  ],
  lot: {
    width: 40,
    depth: 40,
    patches: [
      { surface: 'paving', x: -20, z: -2, width: 40, depth: 2 },
      { surface: 'bed', x: -18, z: -26, width: 4, depth: 20 },
      { surface: 'bed', x: 14, z: -26, width: 4, depth: 20 },
    ],
    hedges: [],
    walls: [],
    trees: [
      { x: -16, z: -4.6, height: 6.5 },
      { x: 16, z: -4.6, height: 6.5 },
    ],
    lights: [
      { x: -6, z: -1.6 },
      { x: 6, z: -1.6 },
    ],
  },
};
