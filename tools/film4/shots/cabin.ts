/** Row five: a stranger at the window, him in the middle, and the chair with the aisle seat to itself. */

import { ease, glide, type ActedShot } from '../shot.ts';

/** The row, and how far ahead of its line a sitter's hips are. */
const ROW_Z = -5.12;
const SAT_Z = ROW_Z + 0.34;
const CUSHION_Y = 0.15;
const AISLE_X = 0.65;
const MIDDLE_X = 1.39;

export const CABIN: readonly ActedShot[] = [
  {
    id: 'belted',
    stage: 'acted',
    page: 'cabin.html',
    query: 'view=aisle&air=1',
    seconds: 3.5,
    at: (t) => {
      const round = ease(t, 1.7, 2.2);
      return {
        sun: { from: [70, 22], at: [1, 0.6, ROW_Z], power: 2.2, color: '#ffd9a6', reach: 6 },
        /* From the aisle, a row ahead: the chair first, then him behind it. */
        cam: glide(
          { pos: [-0.62, 1.3, ROW_Z + 0.62], look: [1.1, 0.68, SAT_Z - 0.34], fov: 56 },
          { pos: [-0.52, 1.22, ROW_Z + 0.58], look: [1.16, 0.72, SAT_Z - 0.28], fov: 50 },
          t,
          0,
          3.5,
        ),
        chair: { at: [AISLE_X, CUSHION_Y, SAT_Z + 0.02], turn: 0 },
        cast: [
          {
            id: 'freeloader',
            x: MIDDLE_X,
            z: SAT_Z,
            facing: 0,
            seat: CUSHION_Y,
            clip: t < 2 ? 'seated-talk' : 'seated-listen',
            face: t < 2 ? 'proud' : 'smug',
            /* To the chair, and then to whoever is asking. */
            look: [AISLE_X - round * 0.7, 0.6 + round * 0.6, SAT_Z + 0.2 + round * 0.4],
          },
        ],
      };
    },
  },
];
