/** Market Row: a chair going along the street above the ploughed snow, all by itself. Then him. */

import type { StillActor } from '../../../apps/client/src/stills/stillStage.ts';
import { glide, onHead, walk, type ActedShot } from '../shot.ts';

/** The pavement outside the shops, and its height. */
const PAVEMENT = { z: 19.9, y: 0.14 } as const;

const NIGHT = {
  page: 'index.html',
  query: 'play&at=home-kerb&debug=1&hour=23.8&weather=bright',
} as const;

export const ROW: readonly ActedShot[] = [
  {
    id: 'ridge',
    stage: 'acted',
    page: 'index.html',
    query: 'play&at=home-kerb&debug=1&hour=9.6&weather=bright',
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
        light: { haze: 0.0015, fill: 0, room: 0.55 },
        sun: { from: [58, 24], at: [-28, 0.5, 20], power: 3.2, color: '#ffc890', reach: 14 },
        cam: glide(
          { pos: [s.x + 4.2, 1.55, 27.2], look: [s.x - 0.1, 1.72, 19.9], fov: 25 },
          { pos: [s.x + 3.7, 2.9, 26.3], look: [s.x + 0.1, 1.05, 19.9], fov: 28 },
          t,
          1.7,
          2.9,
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
  {
    /* Straight down on the sleeping street: one red dot going home. */
    id: 'row-night',
    stage: 'acted',
    ...NIGHT,
    seconds: 3,
    at: (t) => {
      const s = walk(
        [
          [-34, 25.2],
          [-28, 25.8],
        ],
        1.4,
        t,
        -0.5,
      );
      const him: StillActor = {
        id: 'freeloader',
        x: s.x,
        z: s.z,
        facing: s.facing,
        speed: s.speed,
        face: 'sleepy',
      };
      return {
        outdoor: true,
        without: ['street-traffic'],
        cam: glide(
          { pos: [-24, 30, 33], look: [-27, 0, 23.5], fov: 44 },
          { pos: [-25, 17, 32], look: [-28.5, 0, 24.4], fov: 40 },
          t,
          0,
          3,
        ),
        chair: onHead(him),
        cast: [him],
      };
    },
  },
];
