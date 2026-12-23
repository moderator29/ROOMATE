/** Riverside Central: the platform, and a full carriage with one empty chair that is taken. */

import type { CharacterId } from '../../../packages/content/src/index.ts';
import type { StillActor, StillSpec, Vec3 } from '../../../apps/client/src/stills/stillStage.ts';
import { glide, onHead, walk, type ActedShot } from '../shot.ts';

/** White on white in the station: a little more weight in the darks. */
const GRADE = { curve: '0/0 0.25/0.16 0.7/0.66 1/0.97', saturation: 1.1 } as const;

/** The first car, which the station leaves empty for a player's view of it: how far on from the second. */
const CAR = 20.4;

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

const CHAIR = { at: [19.55, 0, -31.35], turn: -35 } as const;

function aboard(t: number): StillSpec {
  return {
    contact: true,
    light: { fill: 1.2 },
    chair: CHAIR,
    cast: [
      rider('freeloader', 18.5, FAR, {
        clip: t < 2 ? 'seated-listen' : 'seated-talk',
        face: t < 2 ? 'suspicious' : 'deadpan',
        look: t < 2.6 ? [19.55, 0.4, -31.35] : [20.6, 1, -31.2],
      }),
      {
        id: 'banker',
        x: 20.6,
        z: -31.25,
        facing: -85,
        clip: t < 2.8 ? 'talk' : null,
        face: t < 2.8 ? 'pleading' : 'sulking',
        look: t < 1.4 ? [19.55, 0.35, -31.35] : [18.5, 0.8, -30.5],
      },
      ...ABOARD,
    ],
  };
}

/** A stage written for the second car, moved on into the first. */
function inFirstCar({ cam, chair, cast, ...rest }: StillSpec): StillSpec {
  const on = ([x, y, z]: Vec3): Vec3 => [x + CAR, y, z];
  return {
    ...rest,
    ...(cam === undefined ? {} : { cam: { ...cam, pos: on(cam.pos), look: on(cam.look) } }),
    ...(chair === undefined ? {} : { chair: { ...chair, at: on(chair.at) } }),
    cast: (cast ?? []).map((one) => ({
      ...one,
      x: one.x + CAR,
      ...(one.look === undefined ? {} : { look: on(one.look) }),
    })),
  };
}

export const RAIL: readonly ActedShot[] = [
  {
    ...PAGE,
    id: 'platform',
    stage: 'acted',
    grade: GRADE,
    seconds: 3.5,
    at: (t) => {
      const s = walk(
        [
          [6, -35.65],
          [10.6, -35.6],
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
        cam: glide(
          { pos: [11.6, 1.1, -36.35], look: [6.6, 1.08, -35.45], fov: 42 },
          { pos: [14, 1.05, -36.35], look: [10.5, 1.02, -35.5], fov: 40 },
          t,
          0,
          3.5,
        ),
        contact: true,
        alone: true,
        chair: onHead(him, 62),
        cast: [
          him,
          { id: 'student', x: 9.3, z: -36.4, facing: -25, face: 'surprised', look: seen },
          /* Farther along, minding their trains: nobody twice. */
          { id: 'cook', x: 4.4, z: -34.6, facing: 25, clip: 'talk', look: [5.2, 0.9, -34] },
          { id: 'shopkeeper', x: 5.1, z: -34.1, facing: 215, clip: 'listen' },
          { id: 'musician', x: 2.2, z: -36.5, facing: 80, face: 'happy', look: seen },
          { id: 'influencer', x: 0.6, z: -34.7, facing: 10, clip: 'phone' },
          {
            id: 'nurse',
            x: 9.6,
            z: -34.85,
            facing: 200,
            clip: 'talk',
            face: 'giggle',
            look: seen,
          },
          {
            id: 'techbro',
            x: 10.1,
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
    grade: GRADE,
    seconds: 1.8,
    at: (t) =>
      inFirstCar({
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
    grade: GRADE,
    seconds: 4,
    at: (t) =>
      inFirstCar({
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
