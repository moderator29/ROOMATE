/**
 * The lever on every hinged door, at a raccoon's elbow (`REST.cutFor`).
 *
 * One shape for the doors that open by themselves (`AutoDoors.tsx`) and the
 * doors in the data (`kinds/walls.ts`): a round rose on the leaf, a short
 * neck and a bar towards the hinge, the same on both faces.
 */

import { AUTO_DOOR, REST } from '@roomate/content';
import { CylinderGeometry, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const LEVER_HEIGHT_M = REST.cutFor.doorHandleM;

let made: BufferGeometry | null = null;

/**
 * Both faces' levers as one shape: at the origin is the middle of the leaf's
 * thickness, the bar reaches towards -x, and the leaf's faces are at ±z.
 */
export function leverGeometry(): BufferGeometry {
  if (made !== null) return made;
  const { rose, neck, bar } = AUTO_DOOR.lever;
  const face = AUTO_DOOR.thickness / 2;
  const parts = [1, -1].flatMap((side) => [
    new CylinderGeometry(rose.radius, rose.radius, rose.deep, 20)
      .rotateX(Math.PI / 2)
      .translate(0, 0, side * (face + rose.deep / 2)),
    new CylinderGeometry(neck.radius, neck.radius, neck.out, 10)
      .rotateX(Math.PI / 2)
      .translate(0, 0, side * (face + neck.out / 2)),
    new CylinderGeometry(bar.radius, bar.radius, bar.length + bar.radius * 2, 12)
      .rotateZ(Math.PI / 2)
      .translate(-bar.length / 2, 0, side * (face + neck.out)),
  ]);
  made = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return made;
}
