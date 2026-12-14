/**
 * The materials worn things are drawn in: one per colour, shared by every
 * raccoon wearing anything in that colour, so two flatmates in the same
 * jumper — or two builders in the same hi-vis — cost one material, not two.
 */

import { MeshLambertMaterial } from 'three';

const materials = new Map<string, MeshLambertMaterial>();

/** The matte material for this colour, made on first use. */
export function matte(colour: string): MeshLambertMaterial {
  const found = materials.get(colour);
  if (found) return found;
  const made = new MeshLambertMaterial({ color: colour });
  materials.set(colour, made);
  return made;
}
