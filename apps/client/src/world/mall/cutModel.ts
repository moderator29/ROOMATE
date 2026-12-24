/**
 * A gallery model that is sat on, or sat up to, brought down to a raccoon
 * (`MODEL_CUTS`): its legs come down under it and its back stands on the
 * lower seat, where shrinking the whole of it would leave a toy.
 */

import type { BufferGeometry } from 'three';
import { Vector3 } from 'three';
import { cutHeight, type ModelCut } from '@roomate/content';

/** Cuts a geometry standing on its own floor in place. `scale` is what it is drawn at afterwards. */
export function cutModel(geometry: BufferGeometry, model: ModelCut, scale = 1): void {
  const { depthKeeps } = model;
  const cut = { ...model.cut, to: model.cut.to / scale };
  if (cut.to >= cut.from) return;
  const position = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const n = new Vector3();
  for (let i = 0; i < position.count; i += 1) {
    const y = position.getY(i);
    const tall = y <= cut.from ? cut.to / cut.from : cut.keeps;
    position.setY(i, cutHeight(y, cut));
    position.setZ(i, position.getZ(i) * depthKeeps);
    n.fromBufferAttribute(normal, i);
    n.set(n.x, n.y / tall, n.z / depthKeeps).normalize();
    normal.setXYZ(i, n.x, n.y, n.z);
  }
  position.needsUpdate = true;
  normal.needsUpdate = true;
}
