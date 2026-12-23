/**
 * The third floor landing of Number 14 as a lens inside it sees it: the game
 * leaves its south and east sides low, to be looked into from above.
 */

import { NUMBER_14_THIRD } from '../../building/number-14.js';
import type { InteriorDef } from '../../apartment/types.js';

export const CLOSED_LANDING: InteriorDef = {
  ...NUMBER_14_THIRD,
  walls: NUMBER_14_THIRD.walls.map((wall) =>
    wall.kind === 'low'
      ? { ...wall, kind: wall.id === 'landing-core' ? 'partition' : 'exterior' }
      : wall,
  ),
};
