/**
 * Fern Close in the evening: from the air, one red dot going up a path; then
 * two friends' homes, at each of which he is made very welcome, and stays.
 */

import type { StillActor } from '../../../apps/client/src/stills/stillStage.ts';
import { glide, onHead, sitting, walk, type ActedShot } from '../shot.ts';
import { bowlAt, foodAt, mugAt } from '../table.ts';

/** Supper at Number 4, laid down the middle, with a bowl at every place. */
const SUPPER = [
  bowlAt(4.15, 6.52, 'bowl-1'),
  bowlAt(4.85, 6.52, 'bowl-2'),
  bowlAt(5.55, 6.52, 'bowl-3'),
  bowlAt(4.15, 7.1, 'bowl-4'),
  bowlAt(5.72, 6.95, 'bowl-5'),
  foodAt('bread-loaf', 4.5, 6.8, 20),
  foodAt('noodle-bowl', 5.2, 6.8),
  foodAt('block-cheese', 4.05, 6.8, 70),
  mugAt(4.45, 6.55, 'mug-1'),
  mugAt(5.3, 7.1, 'mug-2'),
  mugAt(5.8, 7.15, 'mug-3'),
] as const;

export const HOMES: readonly ActedShot[] = [
  {
    id: 'lane',
    stage: 'acted',
    page: 'homes.html',
    query: 'lane=fern-close&view=drone&hour=18.6&tier=high',
    seconds: 3,
    at: (t) => {
      const s = walk(
        [
          [-4, 6.5],
          [0.4, 5.6],
          [0.6, 0],
        ],
        1.5,
        t,
      );
      const him: StillActor = {
        id: 'freeloader',
        x: s.x,
        y: 0.12,
        z: s.z,
        facing: s.facing,
        speed: s.speed,
      };
      return {
        outdoor: true,
        cam: glide(
          { pos: [-26, 19, 27], look: [0, 0, -4], fov: 46 },
          { pos: [-13, 9, 17], look: [0.6, 0.6, 1], fov: 42 },
          t,
          0,
          3,
        ),
        chair: onHead(him),
        cast: [him],
      };
    },
  },
  {
    /* The Tech Bro's fire: the best seat in the house is the one he came with. */
    id: 'glasshouse',
    stage: 'acted',
    page: 'stills.html',
    query: 'set=flat&home=glasshouse&hour=19.8&outside=winter',
    seconds: 2.5,
    at: (t) => {
      const { actor, chair } = sitting(
        { x: 2.05, y: 0, z: 3.3, turn: 62 },
        { id: 'freeloader', clip: 'sip-mug', face: 'happy', look: [4.25, 0.7, 4.65] },
      );
      return {
        cam: glide(
          { pos: [5.3, 1.25, 1.35], look: [2.3, 0.62, 3.75], fov: 46 },
          { pos: [4.9, 1.15, 1.6], look: [2.3, 0.6, 3.75], fov: 43 },
          t,
          0,
          2.5,
        ),
        chair,
        cast: [
          actor,
          {
            id: 'techbro',
            x: 4.25,
            z: 4.65,
            facing: 180,
            on: { home: 'glasshouse', thing: 'sofa-long', seat: 1 },
            clip: 'seated-talk',
            face: 'cheeky',
            look: [2.05, 0.8, 3.3],
          },
          {
            id: 'gymbro',
            x: 1.45,
            z: 4.55,
            facing: 105,
            clip: 'pose-flex',
            face: 'proud',
          },
        ],
      };
    },
  },
  {
    /* Supper at the Shopkeeper's: six chairs, and one of them is red. */
    /* From the empty side of the table: every face of theirs, and all of the red chair. */
    id: 'supper',
    stage: 'acted',
    page: 'stills.html',
    query:
      'set=flat&home=number-4&hour=20.5&outside=winter&clear=chair-s2,chair-s3,fruit-table,vase-table,plant-dining',
    seconds: 3,
    at: (t) => {
      const { actor, chair } = sitting(
        { x: 6.22, y: 0, z: 6.8, turn: -90 },
        { id: 'freeloader', clip: 'eat-sandwich', face: 'love-struck' },
      );
      const him = [6.22, 0.8, 6.8] as const;
      const guest = (
        id: 'shopkeeper' | 'banker' | 'caretaker' | 'student',
        x: number,
        z: number,
        rest: Partial<StillActor>,
      ): StillActor => ({ id, x, z, facing: z < 7 ? 0 : 180, seat: 0.49, ...rest });
      return {
        cam: glide(
          { pos: [5.25, 1.45, 8.8], look: [5.2, 0.72, 6.5], fov: 50 },
          { pos: [5.45, 1.3, 8.55], look: [5.45, 0.74, 6.5], fov: 46 },
          t,
          0,
          3,
        ),
        chair,
        food: SUPPER,
        cast: [
          actor,
          guest('banker', 4.15, 6.05, { clip: 'seated-talk', face: 'happy' }),
          guest('shopkeeper', 4.85, 6.05, { clip: 'seated-listen', face: 'giggle', look: him }),
          guest('caretaker', 5.55, 6.05, { clip: 'seated-argue', face: 'suspicious', look: him }),
          guest('student', 4.15, 7.55, { clip: 'seated-doze', face: 'asleep' }),
        ],
      };
    },
  },
];
