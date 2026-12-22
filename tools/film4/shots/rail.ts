/** Riverside Central: the platform, and a full carriage with one empty chair that is taken. */

import type { CharacterId } from '../../../packages/content/src/index.ts';
import type { StillActor } from '../../../apps/client/src/stills/stillStage.ts';
import { glide, onHead, walk, type FilmShot } from '../shot.ts';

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
  rider('nurse', 17.5, NEAR, { clip: 'seated-doze', face: 'asleep' }),
  rider('student', 18.5, NEAR, { clip: 'seated-phone' }),
  rider('cook', 21.7, NEAR, { clip: 'seated-talk', face: 'happy' }),
  rider('shopkeeper', 22.4, NEAR, { clip: 'seated-listen', face: 'giggle' }),
  rider('musician', 21.4, FAR, { clip: 'seated-sip' }),
  rider('caretaker', 22.4, FAR, { clip: 'seated-doze', face: 'asleep' }),
];

export const RAIL: readonly FilmShot[] = [
  {
    ...PAGE,
    id: 'platform',
    seconds: 3.5,
    at: (t) => {
      const s = walk(
        [
          [13.6, -36],
          [18.6, -35.9],
        ],
        1.35,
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
      return {
        cam: glide(
          { pos: [22.6, 1.05, -36.7], look: [14.6, 1.25, -35.7], fov: 44 },
          { pos: [21.6, 1.0, -36.6], look: [17.8, 1.1, -35.7], fov: 44 },
          t,
          0,
          3.5,
        ),
        chair: onHead(him),
        cast: [him],
      };
    },
  },
  {
    ...PAGE,
    id: 'taken',
    seconds: 4,
    at: (t) => ({
      cam: glide(
        { pos: [16.4, 1.2, -31.55], look: [20.3, 0.75, -31.35], fov: 50 },
        { pos: [17, 1.0, -31.6], look: [20.2, 0.68, -31.3], fov: 44 },
        t,
        0,
        4,
      ),
      chair: { at: [19.7, 0, -31.3], turn: -90 },
      cast: [
        rider('freeloader', 18.5, FAR, {
          clip: t < 1.8 ? 'seated-phone' : 'seated-talk',
          face: t < 1.8 ? 'smug' : 'deadpan',
          look: t < 1.6 ? [18.5, 0.45, -31.2] : [20.7, 0.95, -31.5],
        }),
        {
          id: 'banker',
          x: 20.65,
          z: -31.7,
          facing: -80,
          clip: t < 2.4 ? 'talk' : null,
          face: t < 2.4 ? 'pleading' : 'sulking',
          look: t < 1.4 ? [19.7, 0.3, -31.25] : [18.5, 0.8, -30.5],
        },
        ...ABOARD,
      ],
    }),
  },
];
