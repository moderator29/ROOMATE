/** Riverside International: every seat at the gate is taken, but he has brought his own. */

import { glide, sitting, type FilmShot } from '../shot.ts';

export const AIRPORT: readonly FilmShot[] = [
  {
    id: 'gate',
    page: 'airport.html',
    query: 'view=gate&panel=off&people=1&hour=15',
    seconds: 3.5,
    at: (t) => {
      const { actor, chair } = sitting(
        { x: 38.6, y: 0, z: 18.9, turn: 20 },
        { id: 'freeloader', clip: 'seated-phone', face: 'smug' },
      );
      return {
        cam: glide(
          { pos: [34.2, 1.35, 23.6], look: [36.6, 0.85, 17.6], fov: 50 },
          { pos: [38.4, 1.1, 22.4], look: [38.7, 0.75, 17.8], fov: 42 },
          t,
          0,
          3.4,
        ),
        chair,
        cast: [actor],
      };
    },
  },
];
