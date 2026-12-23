/** Flat 3B after midnight: everybody asleep, a gap at the table, and at last a chair in it. */

import type { StillActor, StillSpec } from '../../../apps/client/src/stills/stillStage.ts';
import { ease, glide, onHead, sitting, walk, type ActedShot } from '../shot.ts';
import { bowlAt, foodAt, mugAt } from '../table.ts';

/** One of the table's four chairs is away: the flat is one short, as they told him. */
const PAGE = {
  page: 'stills.html',
  query: 'set=flat&hour=0.2&outside=winter&clear=chair-4,laptop-table,fan-standing,plant-tv',
} as const;

/** The gap: the red chair in it faces the table. */
const GAP = { x: 7.6, y: 0, z: 3.95, turn: 180 } as const;

const ASLEEP: readonly StillActor[] = [
  {
    id: 'gymbro',
    x: 0,
    z: 0,
    facing: 180,
    on: { home: 'flat', thing: 'sofa', seat: 0 },
    clip: 'seated-doze',
    face: 'asleep',
  },
  {
    id: 'billpayer',
    x: 0,
    z: 0,
    facing: 180,
    on: { home: 'flat', thing: 'sofa', seat: 1 },
    clip: 'seated-doze',
    face: 'asleep',
  },
  {
    id: 'bosslady',
    x: 0,
    z: 0,
    facing: 0,
    on: { home: 'flat', thing: 'chair-1', seat: 0 },
    clip: 'seated-doze',
    face: 'asleep',
  },
];

/** What is left of a very good evening, and the one bowl nobody touched. */
const LEFT_OVER = [
  bowlAt(6.45, 2.95, 'left-1'),
  bowlAt(7.5, 2.95, 'left-2'),
  bowlAt(6.5, 3.45, 'left-3'),
  foodAt('noodle-bowl', 7.58, 3.42),
  foodAt('cold-pizza', 6.98, 3.2, 25),
  mugAt(6.75, 2.92, 'mug-1'),
  mugAt(7.22, 3.0, 'mug-2'),
  mugAt(7.05, 3.52, 'mug-3'),
] as const;

const LIGHT: StillSpec['light'] = { fill: 1 };

/** Somebody left the lamp on over the one empty place. */
const LEFT_ON = { power: 14, color: '#ffd9a0', height: 2.3 } as const;

export const FLAT: readonly ActedShot[] = [
  {
    ...PAGE,
    id: 'hush',
    stage: 'acted',
    seconds: 4,
    at: (t) => {
      const s = walk(
        [
          [4.3, 1.8],
          [7.3, 1.8],
          [8.4, 2.7],
          [8.4, 3.6],
        ],
        0.95,
        t,
      );
      const him: StillActor = {
        id: 'freeloader',
        x: s.x,
        z: s.z,
        facing: s.facing,
        speed: s.speed,
        face: 'nervous',
      };
      return {
        light: LIGHT,
        food: LEFT_OVER,
        cam: glide(
          { pos: [9.7, 1.35, 1.2], look: [5.6, 0.7, 2.9], fov: 50 },
          { pos: [10, 1.3, 1.5], look: [6.9, 0.8, 2.6], fov: 50 },
          t,
          0,
          4,
        ),
        chair: onHead(him),
        cast: [him, ...ASLEEP],
      };
    },
  },
  {
    /* Under the table's edge: four iron feet coming down on a sleeping floor. */
    ...PAGE,
    id: 'down',
    stage: 'acted',
    seconds: 2.5,
    at: (t) => {
      const up = 0.24 * (1 - ease(t, 0.1, 1.7));
      const him: StillActor = {
        id: 'freeloader',
        x: GAP.x,
        z: GAP.z + 0.56,
        facing: 180,
        face: t < 1.75 ? 'nervous' : 'gasp',
        look: t < 1.75 ? [GAP.x, 0.1, GAP.z] : [4.2, 0.7, 3.9],
        armful: { ahead: 0.34, up: 0.6 + up, apart: 0.34 },
      };
      return {
        light: LIGHT,
        food: LEFT_OVER,
        cam: glide(
          { pos: [9.2, 0.24, 3.3], look: [7.5, 0.34, 4.05], fov: 40 },
          { pos: [9.15, 0.5, 3.2], look: [7.5, 0.62, 4.05], fov: 46 },
          t,
          1.5,
          2.4,
        ),
        chair: { at: [GAP.x, up, GAP.z], turn: GAP.turn, tilt: 4 * (1 - ease(t, 1.5, 1.75)), lit: LEFT_ON },
        cast: [him, ...ASLEEP],
      };
    },
  },
  {
    ...PAGE,
    id: 'sits',
    stage: 'acted',
    seconds: 5,
    at: (t) => {
      const { actor, chair } = sitting(GAP, {
        id: 'freeloader',
        clip: t < 3.6 ? 'seated-phone' : 'seated-doze',
        face: t < 1.4 ? 'sleepy' : t < 2.4 ? 'side-eye' : t < 3.6 ? 'smug' : 'asleep',
        look: [7.6 - ease(t, 1.2, 1.7) * 1.6 + ease(t, 2.2, 2.6) * 1.6, 0.8, 3.1],
      });
      return {
        light: LIGHT,
        food: LEFT_OVER,
        cam: glide(
          { pos: [6.75, 1.25, 1.5], look: [7.35, 0.85, 3.6], fov: 46 },
          { pos: [7.05, 1.15, 1.95], look: [7.55, 0.9, 3.8], fov: 38 },
          t,
          0,
          3.6,
        ),
        chair: { ...chair, lit: LEFT_ON },
        cast: [actor, ...ASLEEP],
      };
    },
  },
];
