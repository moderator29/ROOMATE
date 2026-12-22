/** Row five: a stranger at the window, the chair in the middle with a seat of its own, him on the aisle. */

import { glide, type ActedShot } from '../shot.ts';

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
    at: (t) => ({
      sun: { from: [70, 22], at: [1, 0.6, ROW_Z], power: 2.2, color: '#ffd9a6', reach: 6 },
      cam: glide(
        { pos: [0.75, 1.5, ROW_Z + 1.75], look: [1.3, 0.75, SAT_Z], fov: 50 },
        { pos: [0.85, 1.42, ROW_Z + 1.6], look: [1.2, 0.74, SAT_Z], fov: 44 },
        t,
        0,
        3.5,
      ),
      chair: { at: [MIDDLE_X, CUSHION_Y, SAT_Z + 0.02], turn: 0 },
      cast: [
        {
          id: 'freeloader',
          x: AISLE_X,
          z: SAT_Z,
          facing: 0,
          seat: CUSHION_Y,
          clip: t < 2 ? 'seated-talk' : 'seated-listen',
          face: t < 2 ? 'proud' : 'smug',
          look: [MIDDLE_X, 0.6, SAT_Z + 0.2],
        },
      ],
    }),
  },
];
