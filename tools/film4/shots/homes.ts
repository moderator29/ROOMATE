/**
 * Fern Close in the evening: a red chair going up a garden path; then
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
    /* Through the gap in the hedge, to the house that is all window. */
    id: 'lane',
    stage: 'acted',
    page: 'homes.html',
    query: 'lane=fern-close&view=drone&hour=18.2&tier=high',
    seconds: 3,
    at: (t) => {
      const s = walk(
        [
          [-0.05, -6.6],
          [-0.3, -11],
        ],
        1.3,
        t,
        -0.6,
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
        /* Past the lamp post, and nobody of the lane's own walks through him. */
        alone: true,
        light: { fill: 1.4 },
        cam: glide(
          { pos: [1.35, 1.75, -4.75], look: [-0.15, 1.2, -10.5], fov: 52 },
          { pos: [1, 1.55, -6.2], look: [-0.1, 1.15, -11.6], fov: 48 },
          t,
          0,
          3,
        ),
        chair: onHead(him),
        cast: [
          him,
          {
            id: 'techbro',
            x: 0.95,
            y: 0.12,
            z: -11.9,
            facing: 15,
            clip: 'wave',
            face: 'happy',
            look: [s.x, 1.5, s.z],
          },
        ],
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
          { pos: [4.95, 1.25, 1.6], look: [3.05, 0.66, 4], fov: 47 },
          { pos: [4.75, 1.15, 1.8], look: [2.9, 0.64, 4], fov: 45 },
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
            x: 1.75,
            z: 4.75,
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
    grade: { curve: '0/0 0.12/0.12 0.35/0.44 0.7/0.82 1/1', saturation: 1.08 },
    page: 'stills.html',
    query:
      'set=flat&home=number-4&hour=20.5&outside=winter&clear=chair-s1,chair-s2,chair-s3,fruit-table,vase-table,plant-dining',
    seconds: 3.7,
    at: (t) => {
      const { actor, chair } = sitting(
        { x: 6.22, y: 0, z: 6.8, turn: -90 },
        {
          id: 'freeloader',
          clip: 'seated-talk',
          face: 'happy',
          /* To all of them, but on the lens's side of the table. */
          look: [4.7, 1.05, 7.9],
        },
      );
      const guest = (
        id: 'shopkeeper' | 'banker' | 'caretaker',
        x: number,
        z: number,
        rest: Partial<StillActor>,
      ): StillActor => ({ id, x, z, facing: 0, seat: 0.49, ...rest });
      return {
        cam: glide(
          { pos: [5.25, 1.45, 8.8], look: [5.2, 0.72, 6.5], fov: 50 },
          { pos: [5.45, 1.3, 8.55], look: [5.45, 0.74, 6.5], fov: 46 },
          t,
          0,
          3.7,
        ),
        chair: { ...chair, lit: { power: 9, color: '#ffd9a6', height: 2.2 } },
        food: SUPPER,
        cast: [
          actor,
          guest('banker', 4.15, 6.05, { clip: 'seated-talk', face: 'happy' }),
          guest('shopkeeper', 4.85, 6.05, { clip: 'seated-sip', face: 'happy' }),
          /* To the lens's side of him, so that a face is seen under the peak. */
          guest('caretaker', 5.55, 6.05, {
            clip: 'seated-talk',
            face: 'crying-laughing',
            look: [5.9, 1.7, 7.9],
          }),
        ],
      };
    },
  },
];
