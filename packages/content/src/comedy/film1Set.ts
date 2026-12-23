/**
 * Flat 3B dressed for the film's camera.
 *
 * The film's camera rides at ceiling height to look down into the rooms the
 * way the game's does, and the fittings that hang from the ceiling pass
 * right in front of the lens there. They come down for the film; the room
 * keeps its light, which is the home light rig's, not the fittings'.
 *
 * Read from the flat by kind, so a fitting added to the flat (a cove strip,
 * a downlight) comes down with the rest without anyone keeping a list.
 */

import { FLAT_3B } from '../apartment/flat-3b.js';

/** What hangs from a ceiling. */
const HUNG: ReadonlySet<string> = new Set(['ceiling-light', 'ceiling-fan', 'pendant-lamp']);

export const CEILING_FIXTURES: readonly string[] = FLAT_3B.objects
  .filter((object) => HUNG.has(object.kind) && (object.elevation ?? 0) > 1.5)
  .map((object) => object.id);

/** The console behind the sofa and what stands on it, for scenes played back there. */
export const SOFA_CONSOLE: readonly string[] = [
  'console-sofa',
  'plant-corner',
  'plant-forgotten',
  'book-console',
];
