/** Glasswharf: the chair goes up the escalator on its own step, and he goes up behind it. */

import { glide, type FilmShot } from '../shot.ts';

/** The up escalator from the ground floor: where it starts, its length and its rise, metres. */
const UP = { x: -21.93, z: -0.88, run: 11.93, rise: 5.5 } as const;
/** Along the ground for every second on a step: half a metre a second up the slope. */
const PACE = 0.45;
const STEP = 0.014;

const heightAt = (along: number): number => (UP.rise * along) / UP.run + STEP;

export const MALL: readonly FilmShot[] = [
  {
    id: 'escalator',
    page: 'mall.html',
    query: 'view=escalator&panel=off&hour=14',
    seconds: 4,
    at: (t) => {
      const him = 3.6 + t * PACE;
      const chair = him + 0.8;
      return {
        cam: glide(
          { pos: [-11.4, 6.2, -3.4], look: [-17.4, 2.7, -0.7], fov: 44 },
          { pos: [-12.6, 5.6, -2.9], look: [-16.2, 3.0, -0.8], fov: 40 },
          t,
          0,
          4,
        ),
        chair: { at: [UP.x + chair, heightAt(chair), UP.z], turn: -90 },
        cast: [
          {
            id: 'freeloader',
            x: UP.x + him,
            y: heightAt(him),
            z: UP.z,
            facing: 90,
            clip: t < 2.4 ? 'hands-hips' : null,
            face: 'proud',
            look: [UP.x + chair, heightAt(chair) + 0.4, UP.z],
          },
        ],
      };
    },
  },
];
