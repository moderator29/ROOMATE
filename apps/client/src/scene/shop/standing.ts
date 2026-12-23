/**
 * A thing set down the way a thing is set down: on its bottom, touching.
 *
 * The models are built standing dead upright on zero, and a soft packet's
 * seams stop short of it, so a bag of noodles hung a finger above the shelf.
 * A thin thing also does not stand to attention: it leans back a little.
 * Here it is leaned if it is thin, then lowered until its lowest point, the
 * real one and not its box's, meets the board.
 */

import { Group, Mesh, Vector3 } from 'three';

/** Thinner than this share of its height, a thing leans. */
const THIN = 0.42;
/** Radians it leans back. */
const LEAN = 0.16;
/** Metres it settles into the board, so no light shows under it. */
const SETTLE = 0.0015;

export interface Size {
  readonly width: number;
  readonly depth: number;
  readonly height: number;
}

/** The lowest point of everything in here, in the group's own space. */
function lowest(group: Group): number {
  const point = new Vector3();
  let low = Infinity;
  group.updateMatrixWorld(true);
  const inverse = group.matrixWorld.clone().invert();
  group.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const mesh = node as Mesh;
    const at = mesh.geometry.getAttribute('position');
    const local = inverse.clone().multiply(mesh.matrixWorld);
    for (let index = 0; index < at.count; index += 1) {
      point.fromBufferAttribute(at, index).applyMatrix4(local);
      low = Math.min(low, point.y);
    }
  });
  return Number.isFinite(low) ? low : 0;
}

/** The thing standing in a group whose zero is the board under it. */
export function stoodUp(thing: Group, size: Size): Group {
  if (size.depth < size.height * THIN) thing.rotation.x = -LEAN;
  const stand = new Group();
  stand.add(thing);
  thing.position.y = -lowest(stand) - SETTLE;
  return stand;
}
