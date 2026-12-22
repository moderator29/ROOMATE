/** The Green in winter: the ducks queue for the one hole in the ice, and he queues behind them. */

import { ease, glide, type FilmShot } from '../shot.ts';

/** The end of the ducks' queue, a place behind the last of them, and the floor there. */
const END = { x: 46.9, z: 44.95, y: 2.95, facing: -135 } as const;
const SEAT = 0.3;

export const LAKE: readonly FilmShot[] = [
  {
    id: 'queue',
    page: 'districts.html',
    query: 'district=green&panel=off&hour=14&minute=40',
    seconds: 5,
    at: (t) => ({
      outdoor: true,
      cam: glide(
        { pos: [39.2, 1.95, 40.6], look: [37.4, 1.2, 35.2], fov: 38 },
        { pos: [49.6, 4.0, 47.2], look: [44.2, 2.85, 42.4], fov: 42 },
        t,
        0.3,
        3.6,
      ),
      chair: { at: [END.x, END.y, END.z], turn: END.facing },
      cast: [
        {
          id: 'freeloader',
          x: END.x,
          z: END.z,
          y: END.y,
          facing: END.facing,
          seat: SEAT,
          clip: 'seated-phone',
          face: t < 3.9 ? 'deadpan' : 'side-eye',
          look: [
            END.x - 2 + ease(t, 3.7, 4.2) * 1.2,
            END.y + 0.5 + ease(t, 3.7, 4.2) * 0.4,
            END.z - 2 + ease(t, 3.7, 4.2) * 2.6,
          ],
        },
      ],
    }),
  },
];
