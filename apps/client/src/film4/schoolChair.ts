/**
 * The old school chair the film's red one is built from. Its measurements are
 * written here, not read off the home it stands in: that home is still shut.
 * `schoolChair.test.ts` keeps the two the same chair.
 */

import type { InteriorObjectDef } from '@roomate/content';

export const SCHOOL_CHAIR: InteriorObjectDef = {
  id: 'film-chair-school',
  kind: 'chair',
  room: 'living',
  x: 0,
  z: 0,
  width: 0.38,
  depth: 0.4,
  height: 0.68,
  rotation: 0,
  solid: true,
  kit: 'loft/chair-school',
};
