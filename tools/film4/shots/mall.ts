/** Glasswharf: the chair goes up the escalator on its own step, and he goes up behind it. */

import type { ActedShot } from '../shot.ts';

/** The up escalator from the ground floor: where it starts, its length and its rise, metres. */
const UP = { x: -21.93, z: -0.88, run: 11.93, rise: 5.5 } as const;
/** Along the ground for every second on a step: half a metre a second up the slope. */
const PACE = 0.45;
const STEP = 0.014;

const heightAt = (along: number): number => (UP.rise * along) / UP.run + STEP;

export const MALL: readonly ActedShot[] = [
  {
    id: 'escalator',
    stage: 'acted',
    page: 'mall.html',
    query: 'view=escalator&panel=off&hour=14',
    seconds: 4,
    at: (t) => {
      const him = 3.4 + t * PACE;
      const chair = him + 0.8;
      const down = 8.6 - t * PACE;
      /* Between the two rails, ahead of them, going up as they do. */
      const lens = 7.6 + t * PACE * 0.7;
      return {
        light: { fill: 1.4 },
        cam: {
          pos: [UP.x + lens, heightAt(lens) + 1.25, UP.z + 0.12],
          look: [UP.x + him + 0.4, heightAt(him) + 0.75, UP.z],
          fov: 46,
        },
        chair: { at: [UP.x + chair, heightAt(chair), UP.z], turn: 90 },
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
          {
            id: 'bosslady',
            x: UP.x + down,
            y: heightAt(down),
            z: -UP.z,
            facing: -90,
            face: 'suspicious',
            look: [UP.x + chair, heightAt(chair) + 0.5, UP.z],
          },
        ],
      };
    },
  },
];
