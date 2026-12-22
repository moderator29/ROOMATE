/** The Deep End: a full floor, one red chair under the mirror ball, and him asleep on it. */

import { glide, type FilmShot } from '../shot.ts';

const CHAIR = { x: 2, y: -1.15, z: -0.3 } as const;

export const CLUB: readonly FilmShot[] = [
  {
    id: 'dance-floor',
    page: 'nightlife.html',
    query: 'inside=deep-end&panel=off',
    seconds: 5,
    at: (t) => ({
      cam: glide(
        { pos: [-8.6, 2.5, 1.4], look: [3, -0.2, 0], fov: 50 },
        { pos: [-0.55, -0.15, 0.25], look: [2.1, -0.5, -0.32], fov: 40 },
        t,
        0.2,
        4.6,
      ),
      chair: { at: [CHAIR.x, CHAIR.y, CHAIR.z], turn: -88 },
      cast: [
        {
          id: 'freeloader',
          x: CHAIR.x,
          y: CHAIR.y,
          z: CHAIR.z,
          facing: -88,
          seat: 0.3,
          clip: 'seated-doze',
          face: 'asleep',
        },
      ],
    }),
  },
];
