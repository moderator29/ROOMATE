/** Gull Point: the chair at the edge of the sea, the sun going down, and still not home. */

import { ease, glide, sitting, type ActedShot } from '../shot.ts';

/** Out past the wet sand, where the water comes over the chair's feet. */
const SPOT = { x: -20, y: -1.84, z: -46, turn: 190 } as const;

/** The end of the mole, the lit harbour before him. Its height is read off the drawn stone. */
const QUAY = { x: 97.5, y: 0.6, z: -102.6, turn: 45 } as const;

export const COAST: readonly ActedShot[] = [
  {
    id: 'sunset',
    stage: 'acted',
    page: 'coast.html',
    query: 'district=coast&panel=off&hour=17&minute=50',
    seconds: 5,
    at: (t) => {
      const round = ease(t, 3, 3.6);
      const { actor, chair } = sitting(SPOT, {
        id: 'freeloader',
        clip: 'seated-phone',
        face: 'happy',
        look: [SPOT.x - 1 + round * 2.6, SPOT.y + 0.7, SPOT.z - 4 + round * 5.6],
      });
      return {
        outdoor: true,
        alone: true,
        light: { fill: 1.4 },
        /* The sun they are looking at, on the edges of them both. */
        sun: {
          from: [172, 14],
          at: [SPOT.x + 1, SPOT.y + 0.5, SPOT.z],
          power: 3,
          color: '#ffb48a',
          reach: 8,
          shadow: false,
        },
        cam: glide(
          {
            pos: [SPOT.x + 3.2, SPOT.y + 1.1, SPOT.z + 5.4],
            look: [SPOT.x - 1.8, SPOT.y + 1.15, SPOT.z - 10],
            fov: 46,
          },
          {
            pos: [SPOT.x + 1.9, SPOT.y + 0.95, SPOT.z + 3],
            look: [SPOT.x - 0.9, SPOT.y + 0.85, SPOT.z - 5.5],
            fov: 40,
          },
          t,
          0,
          4.4,
        ),
        chair,
        cast: [
          actor,
          {
            id: 'student',
            x: SPOT.x + 2.2,
            y: SPOT.y,
            z: SPOT.z - 0.2,
            facing: -70,
            clip: 'hands-hips',
            face: 'surprised',
            look: [SPOT.x, SPOT.y + 0.6, SPOT.z],
          },
        ],
      };
    },
  },
  {
    id: 'harbour',
    stage: 'acted',
    page: 'coast.html',
    query: 'district=coast&panel=off&hour=20&minute=30',
    seconds: 3,
    at: (t) => {
      const { actor, chair } = sitting(QUAY, { id: 'freeloader', face: 'happy' });
      return {
        outdoor: true,
        cam: glide(
          { pos: [92.5, 2.7, -106.5], look: [128, 0.4, -72], fov: 46 },
          { pos: [94, 2.3, -105.5], look: [118, 0.7, -82], fov: 44 },
          t,
          0,
          3,
        ),
        chair,
        cast: [actor],
      };
    },
  },
];
