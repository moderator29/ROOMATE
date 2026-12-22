/** Glasswharf: the chair goes up the escalator on its own step, and he goes up behind it. */

import { ESCALATOR } from '../../../packages/content/src/building/vertical.ts';
import type { ActedShot } from '../shot.ts';

/** The up escalator from the ground floor: where its bottom plate is, and its rise, metres. */
const UP = { x: -21.93, z: -0.88, rise: 5.5 } as const;
/** The treads, as `packages/sim/src/mall/escalator.ts` lays them. */
const SLOPE = Math.tan((ESCALATOR.inclineDeg * Math.PI) / 180);
const FLAT = ESCALATOR.flatSteps * ESCALATOR.stepDepth;
const RUN = 2 * FLAT + UP.rise / SLOPE;
const PITCH = RUN / Math.round(RUN / ESCALATOR.stepDepth);
const PACE = ESCALATOR.speed * Math.cos(Math.atan(SLOPE));
/** A tread's top over its own line, metres. */
const TREAD = 0.014;

/** The middle of one tread on the slope, `t` seconds in: along the ground, and up. */
function tread(index: number, t: number): { readonly along: number; readonly up: number } {
  const along = index * PITCH + PACE * t;
  return { along, up: SLOPE * (along - FLAT) + TREAD };
}

/** The chair's tread as the shot opens, and his: the next but one below it. */
const CHAIR = 11;
const HIM = CHAIR - 2;

export const MALL: readonly ActedShot[] = [
  {
    id: 'escalator',
    stage: 'acted',
    grade: { curve: '0/0 0.12/0.09 0.4/0.47 0.75/0.86 1/1', saturation: 1.1 },
    page: 'mall.html',
    query: 'view=escalator&panel=off&hour=14',
    seconds: 4,
    at: (t) => {
      const him = tread(HIM, t);
      const chair = tread(CHAIR, t);
      /* Between the two rails, ahead of them, going up a little slower than they do. */
      const lens = tread(HIM + 8, t * 0.85);
      const seat = [UP.x + chair.along, chair.up + 0.4, UP.z] as const;
      return {
        station: t,
        light: { fill: 3 },
        cam: {
          pos: [UP.x + lens.along, lens.up + 1.05, UP.z + 0.1],
          look: [UP.x + him.along + 0.3, him.up + 0.72, UP.z],
          fov: 40,
        },
        chair: { at: [UP.x + chair.along, chair.up, UP.z], turn: 90 },
        cast: [
          {
            id: 'freeloader',
            x: UP.x + him.along,
            y: him.up,
            z: UP.z,
            facing: 90,
            face: t < 1.6 ? 'suspicious' : t < 2.8 ? 'side-eye' : 'happy',
            look: t < 1.6 || t >= 2.8 ? seat : [UP.x + him.along + 1.2, him.up + 0.9, UP.z + 1.8],
          },
          {
            id: 'bosslady',
            x: UP.x + 6.9 - PACE * t,
            y: SLOPE * (6.9 - PACE * t - FLAT) + TREAD,
            z: -UP.z,
            facing: -90,
            face: 'suspicious',
            look: seat,
          },
        ],
      };
    },
  },
];
