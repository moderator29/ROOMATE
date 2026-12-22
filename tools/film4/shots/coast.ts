/** Gull Point: the chair at the edge of the sea, the sun going down, and still not home. */

import { ease, glide, type FilmShot } from '../shot.ts';

const SPOT = { x: -38, y: -1.1, z: -42 } as const;

export const COAST: readonly FilmShot[] = [
  {
    id: 'sunset',
    page: 'coast.html',
    query: 'district=coast&panel=off&hour=18&minute=20',
    seconds: 5,
    at: (t) => ({
      outdoor: true,
      cam: glide(
        { pos: [-34.6, SPOT.y + 1.15, -36.4], look: [-40.5, SPOT.y + 0.9, -52], fov: 46 },
        { pos: [-36.2, SPOT.y + 1.0, -38.9], look: [-39.6, SPOT.y + 0.75, -48], fov: 40 },
        t,
        0,
        4.4,
      ),
      chair: { at: [SPOT.x, SPOT.y, SPOT.z], turn: 190 },
      cast: [
        {
          id: 'freeloader',
          x: SPOT.x,
          y: SPOT.y,
          z: SPOT.z,
          facing: 190,
          seat: 0.3,
          clip: 'seated-phone',
          face: 'happy',
          look: [
            SPOT.x - 1 + ease(t, 3, 3.6) * 2.6,
            SPOT.y + 0.7,
            SPOT.z - 4 + ease(t, 3, 3.6) * 5.6,
          ],
        },
      ],
    }),
  },
];
