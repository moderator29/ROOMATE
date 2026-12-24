/**
 * The door leaves as they stand this frame, for the lens: a shut door is a
 * wall and an open one is a board beside the way through. `AutoDoors` moves
 * them; the follow camera reads them. And the other way about: a door does
 * not shut on the lens, so the doors ask where it is (`lensInDoorway`).
 */

import { AUTO_DOOR } from '@roomate/content';
import { solidBox, type SolidBox } from './clearance.ts';

const leaves = new Map<string, SolidBox>();
/** The same boxes as a list, built again only when a door is hung or taken away. */
let list: SolidBox[] = [];

export function hangLeaf(id: string): SolidBox {
  const known = leaves.get(id);
  if (known !== undefined) return known;
  const box = solidBox(0, 0, 0, AUTO_DOOR.thickness / 2, 0, 0, 0);
  leaves.set(id, box);
  list = [...leaves.values()];
  return box;
}

/** A leaf as it stands, by the name it was hung by; undefined where none hangs. */
export function leafHung(id: string): SolidBox | undefined {
  return leaves.get(id);
}

export function dropLeaf(id: string): void {
  if (leaves.delete(id)) list = [...leaves.values()];
}

/** A leaf hinged at a spot, running `length` metres the way of `heading` (0 is +z), `top` metres tall. */
export function setLeaf(
  box: SolidBox,
  x: number,
  z: number,
  heading: number,
  length: number,
  top: number,
  /** On its way round, it is no wall to the lens. */
  swinging = false,
): void {
  box.x = x + (Math.sin(heading) * length) / 2;
  box.z = z + (Math.cos(heading) * length) / 2;
  box.halfWidth = AUTO_DOOR.thickness / 2;
  box.halfDepth = length / 2;
  box.cos = Math.cos(heading);
  box.sin = Math.sin(heading);
  box.top = top;
  box.off = swinging;
}

export function doorLeaves(): readonly SolidBox[] {
  return list;
}
