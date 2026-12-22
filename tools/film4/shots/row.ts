/** Market Row: a chair going along the street above the ploughed snow, all by itself. Then him. */

import type { StillActor } from '../../../apps/client/src/stills/stillStage.ts';
import { glide, onHead, walk, type FilmShot } from '../shot.ts';

/** The pavement outside the shops, and its height. */
const PAVEMENT = { z: 19.9, y: 0.14 } as const;

export const ROW: readonly FilmShot[] = [
  {
    id: 'ridge',
    page: 'index.html',
    query: 'play&at=home-kerb&debug=1&hour=11&weather=bright',
    seconds: 4,
    at: (t) => {
      const s = walk(
        [
          [-33.4, PAVEMENT.z],
          [-27.2, PAVEMENT.z],
        ],
        1.55,
        t,
        -0.6,
      );
      const him: StillActor = {
        id: 'freeloader',
        x: s.x,
        y: PAVEMENT.y,
        z: s.z,
        facing: s.facing,
        speed: s.speed,
        face: 'cheeky',
      };
      const seen = [s.x, 1.75, s.z] as const;
      return {
        outdoor: true,
        without: ['street-traffic'],
        cam: glide(
          { pos: [s.x + 0.5, 1.2, 28.4], look: [s.x + 0.35, 1.5, 19.9], fov: 30 },
          { pos: [s.x + 1.6, 3.1, 27.6], look: [s.x + 0.3, 0.95, 19.9], fov: 32 },
          t,
          1.9,
          3.1,
        ),
        banks: [
          { x: -29.5, y: 0, z: 22.6, width: 15, depth: 1.7, height: 1.45, round: 0.5, seed: 4 },
        ],
        chair: onHead(him),
        cast: [
          him,
          {
            id: 'shopkeeper',
            x: -30.1,
            y: PAVEMENT.y,
            z: 18.3,
            facing: 25,
            face: 'surprised',
            look: seen,
          },
          {
            id: 'nurse',
            x: -28.9,
            y: PAVEMENT.y,
            z: 18.2,
            facing: -15,
            face: t < 2.6 ? 'gasp' : 'giggle',
            look: seen,
          },
        ],
      };
    },
  },
];
