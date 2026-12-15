/**
 * Stillwater Lodge, the lakeside resort (ref 06): a long glass lodge with a
 * planted terrace, a pool on a timber deck ringed by loungers and cream
 * umbrellas, curving paths, and a still lake held by conifer ridges on
 * every side. Metres; the lake lies toward -z.
 */

import type { LandformSpec } from './landforms.js';

export const LAKE_RESORT = {
  lake: { level: -0.7, shoreZ: -50, shallow: '#4a7a6e', deep: '#1f3f45' },
  /** The timber deck round the pool, its top above the lawn. */
  deck: { x0: -40, x1: 26, z0: -20, z1: 22, height: 0.35 },
  pool: { x: -8, z: 0, width: 34, depth: 13, deep: 1.8 },
  /** The lodge on the shore: a glass block, and a low wing in front with a planted terrace. */
  lodge: {
    x0: 32,
    x1: 116,
    back: -48,
    front: -28,
    wing: 10,
    storeys: 3,
    storey: 3.7,
    wingHeight: 4.4,
  },
  /** Loungers in rows on the deck, an umbrella between each pair. */
  loungerRows: [
    { z: -15.5, from: -36, to: 20, every: 2.4 },
    { z: 10, from: -36, to: 20, every: 2.4 },
    { z: 16.5, from: -34, to: 18, every: 3.2 },
  ],
  fog: { near: 220, far: 2800 },
} as const;

export const LAKE_RESORT_LAND: readonly LandformSpec[] = [
  {
    id: 'far-shore',
    x: -60,
    z: -460,
    rx: 900,
    rz: 200,
    turn: 0.04,
    height: 85,
    level: -0.7,
    cliff: 0.15,
    forest: 1,
    crown: 5,
    conifer: true,
    beach: false,
    flatTop: false,
    seed: 3.7,
  },
  {
    id: 'west-point',
    x: -300,
    z: -130,
    rx: 260,
    rz: 80,
    turn: 0.45,
    height: 26,
    level: -0.7,
    cliff: 0.05,
    forest: 1,
    crown: 4.5,
    conifer: true,
    beach: false,
    flatTop: false,
    seed: 5.9,
  },
  {
    id: 'east-hill',
    x: 330,
    z: -40,
    rx: 200,
    rz: 300,
    turn: -0.1,
    height: 55,
    level: -0.7,
    cliff: 0.1,
    forest: 1,
    crown: 5,
    conifer: true,
    beach: false,
    flatTop: false,
    seed: 9.2,
  },
  {
    id: 'back-forest',
    x: 40,
    z: 300,
    rx: 700,
    rz: 200,
    turn: 0,
    height: 75,
    level: 0,
    cliff: 0.05,
    forest: 1,
    crown: 5,
    conifer: true,
    beach: false,
    flatTop: false,
    seed: 1.3,
  },
];
