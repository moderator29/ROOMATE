/**
 * Wall treatments: what one room's faces of its walls are finished in.
 *
 * The founder's rejected sheet of 22 December was one cream plaster in every
 * room. A treatment is chosen per room (`InteriorRoomDef.walls`) or for one
 * wall (`WallDef.treatment`), so two rooms either side of a partition each
 * wear their own. Every treatment is drawn from a surface the painter already
 * merges by, so a room costs one draw call for each surface in it.
 */

import type { WallTreatmentId } from '../apartment/types.js';

/** The surfaces a treatment may be drawn in (`scene/props/shapes.tsx`). */
export type TreatmentSurface = 'plaster' | 'old-brick' | 'timber' | 'solid';

export interface WallTreatment {
  /** The main face, floor to ceiling. */
  readonly surface: TreatmentSurface;
  /** Multiplied into the surface: the paint, or a tint over real brick. */
  readonly colour: string;
  /** Skirting along the floor; none on bare brick. */
  readonly skirting?: { readonly colour: string; readonly height: number; readonly proud: number };
  /** The lining round doorways. */
  readonly lining: string;
}

export const WALL_TREATMENTS: Readonly<Record<WallTreatmentId, WallTreatment>> = {
  plaster: {
    surface: 'plaster',
    colour: '#e3d8c5',
    skirting: { colour: '#4a3a2c', height: 0.12, proud: 0.014 },
    lining: '#4a3a2c',
  },
  /** The mill's own brick, cleaned and left: a little of the red taken out. */
  'old-brick': { surface: 'old-brick', colour: '#cfc6a8', lining: '#2b2a29' },
  /** The outside of a home seen only from inside it: where a wall is cut, its thickness. */
  'cut-edge': { surface: 'solid', colour: '#0c0a09', lining: '#0c0a09' },
  'forest-paint': {
    surface: 'plaster',
    colour: '#4c6152',
    skirting: { colour: '#3c4d41', height: 0.14, proud: 0.016 },
    lining: '#3c4d41',
  },
};
