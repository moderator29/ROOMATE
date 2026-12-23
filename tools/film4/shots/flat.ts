/** Flat 3B after midnight: everybody asleep, a gap at the table, and at last a chair in it. */

import type { CharacterId } from '../../../packages/content/src/index.ts';
import type { StillActor, StillSpec } from '../../../apps/client/src/stills/stillStage.ts';
import { ease, glide, onHead, sitting, walk, type ActedShot } from '../shot.ts';
import { bowlAt, foodAt, mugAt } from '../table.ts';

/** One of the table's four chairs is away: the flat is one short, as they told him. */
const PAGE = {
  page: 'stills.html',
  query:
    'set=flat&hour=0.2&outside=winter&clear=chair-4,laptop-table,fan-standing,plant-tv,mirror-dining',
} as const;

/** The gap: the red chair in it faces the table. */
const GAP = { x: 7.6, y: 0, z: 3.95, turn: 180 } as const;

/** All of them at the table, where they sat down to wait for it. */
const at = (id: CharacterId, chair: string, facing: number): StillActor => ({
  id,
  x: 0,
  z: 0,
  facing,
  on: { home: 'flat', thing: chair, seat: 0 },
  clip: 'seated-doze',
  face: 'asleep',
});
const ASLEEP: readonly StillActor[] = [
  at('bosslady', 'chair-1', 0),
  at('billpayer', 'chair-2', 0),
  at('gymbro', 'chair-3', 180),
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
const LEFT_ON = { power: 22, color: '#ffd9a0', height: 3.6 } as const;

export const FLAT: readonly ActedShot[] = [
  {
    ...PAGE,
    id: 'hush',
    stage: 'acted',
    seconds: 4,
    at: (t) => {
      const s = walk(
        [
          [4.3, 1.65],
          [7.3, 1.65],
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
        chair: {
          at: [GAP.x, up, GAP.z],
          turn: GAP.turn,
          tilt: 4 * (1 - ease(t, 1.5, 1.75)),
          lit: LEFT_ON,
        },
        cast: [him, ...ASLEEP],
      };
    },
  },
  {
    ...PAGE,
    id: 'sits',
    stage: 'acted',
    seconds: 5,
    /* In on his face: before it there is only hair. */
    cut: [0.95, 5],
    at: (t) => {
      /* A little askew, towards us, as one sits who has only just sat down: his head has less far to turn. */
      const { actor, chair } = sitting(
        { ...GAP, turn: 152 },
        {
          id: 'freeloader',
          clip: 'seated',
          face: t < 0.8 ? 'sleepy' : 'smug',
          /* Over the table at the ones across from him, half in profile; then at us, and there he stays. */
          look: [
            7.1 + ease(t, 0.7, 1.2) * 1.9,
            0.85 + ease(t, 0.7, 1.2) * 0.4,
            2.4 + ease(t, 0.7, 1.2) * 0.7,
          ],
        },
      );
      return {
        light: LIGHT,
        food: LEFT_OVER,
        cam: glide(
          { pos: [9.45, 1.5, 3.1], look: [7.1, 0.68, 3.3], fov: 48 },
          { pos: [9.25, 1.22, 3.2], look: [7.56, 0.69, 3.9], fov: 41 },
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
