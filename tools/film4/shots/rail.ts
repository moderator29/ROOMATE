/** Riverside Central: the platform, and a full carriage with one empty chair that is taken. */

import { carrying, glide, walk, type FilmShot } from '../shot.ts';

const PAGE = { page: 'rail.html', query: 'view=interior&panel=off&hour=13' } as const;

export const RAIL: readonly FilmShot[] = [
  {
    ...PAGE,
    id: 'platform',
    seconds: 3.5,
    at: (t) => {
      const s = walk(
        [
          [15.2, -35.2],
          [19.6, -34.9],
        ],
        1.35,
        t,
      );
      const { actor, chair } = carrying(
        { id: 'freeloader', x: s.x, z: s.z, facing: s.facing, speed: s.speed, face: 'cheeky' },
        s.gone,
      );
      return {
        cam: glide(
          { pos: [23.8, 1.25, -37.2], look: [15, 1.2, -34.6], fov: 48 },
          { pos: [23.2, 1.2, -36.9], look: [18.6, 0.95, -34.7], fov: 42 },
          t,
          0,
          3.5,
        ),
        chair,
        cast: [actor],
      };
    },
  },
  {
    ...PAGE,
    id: 'taken',
    seconds: 4,
    at: (t) => ({
      cam: glide(
        { pos: [15.6, 1.35, -31.5], look: [20.4, 0.72, -31.4], fov: 52 },
        { pos: [16.9, 1.05, -31.6], look: [20.2, 0.66, -31.3], fov: 44 },
        t,
        0,
        4,
      ),
      chair: { at: [19.7, 0, -31.25], turn: -90 },
      cast: [
        {
          id: 'freeloader',
          x: 18.5,
          z: -30.5,
          facing: 180,
          seat: 0.15,
          clip: t < 1.8 ? 'seated-phone' : 'seated-talk',
          face: t < 1.8 ? 'smug' : 'deadpan',
          look: t < 1.6 ? [18.5, 0.6, -31.5] : [20.7, 0.95, -31.5],
        },
        {
          id: 'banker',
          x: 20.75,
          z: -31.55,
          facing: -85,
          clip: t < 2.4 ? 'talk' : null,
          face: t < 2.4 ? 'pleading' : 'sulking',
          look: t < 1.4 ? [19.7, 0.3, -31.25] : [18.5, 0.8, -30.5],
        },
      ],
    }),
  },
];
