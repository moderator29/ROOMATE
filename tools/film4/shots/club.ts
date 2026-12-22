/** The Deep End: a full floor, one red chair in the light, and him asleep on it. */

import type { StillActor } from '../../../apps/client/src/stills/stillStage.ts';
import { glide, sitting, type ActedShot } from '../shot.ts';

const SPOT = { x: 2, y: -1.15, z: -0.3, turn: -88 } as const;

/** The ones who have noticed: a ring round the chair, turned in to it. */
const ROUND_HIM = [
  { id: 'cook', x: 2.95, z: -1.15, clip: 'laugh', face: 'crying-laughing' },
  { id: 'gymbro', x: 3.05, z: 1.05, clip: 'dance-party', face: 'proud' },
  { id: 'nightowl', x: 0.75, z: -1.95, clip: 'dance-groove', face: 'happy' },
  { id: 'rider', x: 1.75, z: 1.35, clip: 'wave', face: 'giggle' },
] as const satisfies readonly Pick<StillActor, 'id' | 'x' | 'z' | 'clip' | 'face'>[];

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
          ...ROUND_HIM.map(({ id, x, z, clip, face }): StillActor => ({
            id,
            x,
            y: SPOT.y,
            z,
            facing: (Math.atan2(SPOT.x - x, SPOT.z - z) * 180) / Math.PI,
            clip,
            face,
            look: [SPOT.x, SPOT.y + 0.8, SPOT.z],
          })),
        ],
      };
    },
  },
];
