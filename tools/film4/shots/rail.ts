/** Riverside Central: the platform, and a full carriage with one empty chair that is taken. */

import type { CharacterId } from '../../../packages/content/src/index.ts';
import type { StillActor, StillSpec } from '../../../apps/client/src/stills/stillStage.ts';
import { glide, onHead, walk, type ActedShot } from '../shot.ts';

const PAGE = { page: 'rail.html', query: 'view=interior&panel=off&hour=13' } as const;

/** The two benches' cushions, and the way a rider on each faces. */
const NEAR = { z: -32.41, facing: 0 } as const;
const FAR = { z: -30.39, facing: 180 } as const;
const SEAT_Y = 0.15;

function rider(
  id: CharacterId,
  x: number,
  bench: typeof NEAR | typeof FAR,
  rest: Partial<StillActor> = {},
): StillActor {
  return { id, x, z: bench.z, facing: bench.facing, seat: SEAT_Y, ...rest };
}

/** The rest of the car, each minding his own business. */
const ABOARD: readonly StillActor[] = [
  rider('caretaker', 16.4, FAR, { clip: 'seated-doze', face: 'asleep' }),
  rider('musician', 17.4, FAR, { clip: 'seated-sip' }),
  rider('student', 16.5, NEAR, { clip: 'seated-phone' }),
  rider('nurse', 17.6, NEAR, { clip: 'seated-doze', face: 'asleep' }),
  rider('cook', 21.7, FAR, { clip: 'seated-talk', face: 'happy' }),
  rider('shopkeeper', 22.7, FAR, { clip: 'seated-listen', face: 'giggle' }),
  rider('techbro', 21.7, NEAR, { clip: 'seated-phone' }),
  rider('meterreader', 22.7, NEAR, { clip: 'seated-doze', face: 'asleep' }),
];

/** Afternoon sun, low through the glass on the far side of the track. */
const SUN: NonNullable<StillSpec['sun']> = {
  from: [28, 24],
  at: [19.5, 0.5, -32],
  power: 5,
  color: '#ffd9a0',
  reach: 12,
};

const CHAIR = { at: [19.55, 0, -31.35], turn: -35 } as const;

function aboard(t: number): StillSpec {
  return {
    sun: SUN,
    light: { room: 0.55 },
    chair: CHAIR,
    cast: [
      rider('freeloader', 18.5, FAR, {
        clip: t < 2 ? 'seated-listen' : 'seated-talk',
        face: t < 2 ? 'suspicious' : 'deadpan',
        look: t < 2.6 ? [19.55, 0.4, -31.35] : [20.6, 1, -31.2],
      }),
      {
        id: 'banker',
        x: 20.75,
        z: -32,
        facing: -65,
        clip: t < 2.8 ? 'talk' : null,
        face: t < 2.8 ? 'pleading' : 'sulking',
        look: t < 1.4 ? [19.55, 0.35, -31.35] : [18.5, 0.8, -30.5],
      },
      ...ABOARD,
    ],
  };
}

export const RAIL: readonly ActedShot[] = [
  {
    ...PAGE,
    id: 'platform',
    stage: 'acted',
    seconds: 3.5,
    at: (t) => {
      const s = walk(
        [
          [14, -35.65],
          [18.6, -35.6],
        ],
        1.3,
        t,
      );
      const him: StillActor = {
        id: 'freeloader',
        x: s.x,
        z: s.z,
        facing: s.facing,
        speed: s.speed,
        face: 'cheeky',
      };
      const seen = [s.x + 0.2, 1.5, s.z] as const;
      return {
        sun: { ...SUN, at: [18, 0.5, -35.5] },
        light: { room: 0.6 },
        cam: glide(
          { pos: [19.6, 1.1, -36.35], look: [14.6, 1.05, -35.5], fov: 42 },
          { pos: [22, 1.05, -36.35], look: [18.5, 1.0, -35.55], fov: 40 },
          t,
          0,
          3.5,
        ),
        chair: onHead(him),
        cast: [
          him,
          { id: 'student', x: 17.2, z: -36.4, facing: 20, face: 'surprised', look: seen },
          {
            id: 'nurse',
            x: 17.6,
            z: -34.85,
            facing: 200,
            clip: 'talk',
            face: 'giggle',
            look: seen,
          },
          {
            id: 'techbro',
            x: 18.1,
            z: -34.5,
            facing: 215,
            clip: 'listen',
            face: 'gasp',
            look: seen,
          },
        ],
      };
    },
  },
  {
    /* The whole car, and the one empty seat in it. */
    ...PAGE,
    id: 'taken-wide',
    stage: 'acted',
    seconds: 1.8,
    at: (t) => ({
      ...aboard(0),
      cam: glide(
        { pos: [16.2, 1.85, -31.45], look: [20.4, 0.5, -31.35], fov: 50 },
        { pos: [16.7, 1.75, -31.45], look: [20.3, 0.5, -31.35], fov: 47 },
        t,
        0,
        1.8,
      ),
    }),
  },
  {
    /* From the doorway: him, and the chair he has never seen before in his life. */
    ...PAGE,
    id: 'taken',
    stage: 'acted',
    seconds: 4,
    at: (t) => ({
      ...aboard(t),
      cam: glide(
        { pos: [19.75, 1.05, -32.75], look: [19.6, 0.68, -30.9], fov: 60 },
        { pos: [19.6, 1.0, -32.6], look: [19.4, 0.66, -30.8], fov: 54 },
        t,
        0,
        4,
      ),
    }),
  },
];
