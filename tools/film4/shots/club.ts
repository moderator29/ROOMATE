/** The Deep End: a full floor, one red chair in the light, and him asleep on it. */

import { glide, sitting, type ActedShot } from '../shot.ts';

const SPOT = { x: 2, y: -1.15, z: -0.3, turn: -88 } as const;

export const CLUB: readonly ActedShot[] = [
  {
    id: 'dance-floor',
    stage: 'acted',
    page: 'nightlife.html',
    query: 'inside=deep-end&panel=off',
    seconds: 5,
    at: (t) => {
      const { actor, chair } = sitting(SPOT, {
        id: 'freeloader',
        clip: 'seated-doze',
        face: 'asleep',
      });
      return {
        light: { fill: 2 },
        cam: glide(
          { pos: [-8.4, 2.2, 1.6], look: [3, -0.4, -0.2], fov: 44 },
          { pos: [0.55, -0.25, 1.7], look: [2.05, -0.62, -0.3], fov: 42 },
          t,
          0.2,
          4.6,
        ),
        chair: { ...chair, lit: { power: 60, color: '#fff1dc', height: 5 } },
        cast: [
          actor,
          {
            id: 'cook',
            x: 2.95,
            y: SPOT.y,
            z: -1.15,
            facing: -48,
            clip: 'laugh',
            face: 'crying-laughing',
            look: [SPOT.x, SPOT.y + 0.8, SPOT.z],
          },
        ],
      };
    },
  },
];
