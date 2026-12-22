/** The Deep End: a full floor, one red chair in the light, and him asleep on it. */

import type { StillActor } from '../../../apps/client/src/stills/stillStage.ts';
import { crane, sitting, type ActedShot } from '../shot.ts';

/** The widest gap between the club's own dancers: a metre and a half clear all round. */
const SPOT = { x: -1.5, y: -1.15, z: -0.4, turn: -82 } as const;

/** The ones who have noticed: a ring round the chair, turned in to it. */
const ROUND_HIM = [
  { id: 'cook', x: -0.32, z: -0.35, clip: 'laugh', face: 'crying-laughing' },
  { id: 'rider', x: -0.4, z: -1.5, clip: 'wave', face: 'giggle' },
  { id: 'nightowl', x: -1.4, z: 0.9, clip: 'dance-groove', face: 'happy' },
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
        /* Over their heads the whole way, and down in the gap in front of him. */
        cam: crane(
          { pos: [-8.6, 2.2, 1.6], look: [2, -0.4, -0.2], fov: 44 },
          [-5.2, 2.1, -1.9],
          { pos: [-2.75, -0.15, -1.9], look: [-1.42, -0.6, -0.4], fov: 42 },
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
