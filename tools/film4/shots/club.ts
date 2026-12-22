/** The Deep End: a full floor, one red chair under the mirror ball, and him asleep on it. */

import { glide, sitting, type FilmShot } from '../shot.ts';

export const CLUB: readonly FilmShot[] = [
  {
    id: 'dance-floor',
    page: 'nightlife.html',
    query: 'inside=deep-end&panel=off',
    seconds: 5,
    at: (t) => {
      const { actor, chair } = sitting(
        { x: 2, y: -1.15, z: -0.3, turn: -60 },
        { id: 'freeloader', clip: 'seated-doze', face: 'asleep' },
      );
      return {
        cam: glide(
          { pos: [-8.6, 2.5, 1.4], look: [3, -0.2, 0], fov: 50 },
          { pos: [0.75, -0.2, 1.75], look: [2.05, -0.6, -0.35], fov: 40 },
          t,
          0.2,
          4.6,
        ),
        light: { fill: 2.4 },
        chair,
        cast: [actor],
      };
    },
  },
];
