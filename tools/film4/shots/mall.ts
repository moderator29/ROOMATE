/** Glasswharf: up the escalator comes a chair, by itself, on its own step. Then him. */

import { ESCALATOR } from '../../../packages/content/src/building/vertical.ts';
import { ease, glide, mix, walk, type ActedShot } from '../shot.ts';

/** The up escalator from the ground floor: its bottom plate, its line, and its rise, metres. */
const UP = { x: -21.93, z: -0.88, rise: 5.5 } as const;
/** The treads, as `packages/sim/src/mall/escalator.ts` lays them. */
const SLOPE = Math.tan((ESCALATOR.inclineDeg * Math.PI) / 180);
const FLAT = ESCALATOR.flatSteps * ESCALATOR.stepDepth;
const RUN = 2 * FLAT + UP.rise / SLOPE;
const PITCH = RUN / Math.round(RUN / ESCALATOR.stepDepth);
const PACE = ESCALATOR.speed * Math.cos(Math.atan(SLOPE));
/** Half the length of the curve from the climb into the landing, along the ground. */
const CURVE = Math.min(0.6, FLAT / 2);
/** A tread's top over its own line, metres. */
const TREAD = 0.014;

/** How high the treads are, so far along the climb or the top landing. */
function heightAt(along: number): number {
  const top = RUN - FLAT;
  if (along <= top - CURVE) return SLOPE * (along - FLAT);
  if (along >= top + CURVE) return UP.rise;
  return UP.rise - (SLOPE * (top + CURVE - along) ** 2) / (4 * CURVE);
}

/** The middle of one tread, `t` seconds in. */
function tread(index: number, t: number): { readonly x: number; readonly y: number } {
  const along = index * PITCH + PACE * t;
  return { x: UP.x + along, y: heightAt(along) + TREAD };
}

/** The chair's tread, with only the top of its back over the landing as the shot opens; his is two below. */
const CHAIR = 24;
const HIM = CHAIR - 2;

export const MALL: readonly ActedShot[] = [
  {
    id: 'escalator',
    stage: 'acted',
    grade: { curve: '0/0 0.12/0.12 0.4/0.54 0.75/0.9 1/1', saturation: 1.12 },
    page: 'mall.html',
    query: 'view=escalator&panel=off&hour=14',
    seconds: 4,
    at: (t) => {
      const him = tread(HIM, t);
      const chair = tread(CHAIR, t);
      const seat = [chair.x, chair.y + 0.45, UP.z] as const;
      /* Across the bridge on her own business, and stopped by it. */
      const lady = walk(
        [
          [-8.75, -4.7],
          [-8.75, -2],
        ],
        1.35,
        t,
        -0.3,
      );
      return {
        station: t,
        alone: true,
        light: { fill: 3 },
        cam: glide(
          { pos: [-6.7, 6.5, 0.75], look: [-10, 6.0, -1.15], fov: 46 },
          { pos: [-7, 6.4, 0.6], look: [-10, 6.1, -1.1], fov: 42 },
          t,
          0,
          4,
        ),
        chair: { at: [chair.x, chair.y, UP.z], turn: 90 },
        cast: [
          {
            id: 'freeloader',
            x: him.x,
            y: him.y,
            z: UP.z,
            facing: 90,
            face: t < 2.9 ? 'smug' : 'happy',
            look: t < 2.9 ? seat : [lady.x, 6.4, lady.z],
          },
          {
            id: 'bosslady',
            x: lady.x,
            y: UP.rise,
            z: lady.z,
            facing: mix(lady.facing, -42, ease(t, 1.9, 2.4)),
            speed: lady.speed,
            face: t < 1.4 ? 'deadpan' : t < 2.9 ? 'suspicious' : 'gasp',
            ...(t < 1.3 ? {} : { look: t < 2.9 ? seat : ([him.x, him.y + 0.9, UP.z] as const) }),
          },
        ],
      };
    },
  },
];
