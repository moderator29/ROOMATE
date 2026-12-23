import type { InstancedBufferAttribute, InstancedMesh } from 'three';

/**
 * Sends the graphics chip the front of a list written afresh from the start,
 * and not the room kept behind it for a busier moment: a street with forty
 * people in sight sent the places of five hundred, every frame.
 */
export function sendFront(attribute: InstancedBufferAttribute, count: number): void {
  attribute.clearUpdateRanges();
  /* Nothing to send, and a range of nothing is taken to mean all of it. */
  if (count <= 0) return;
  attribute.addUpdateRange(0, count * attribute.itemSize);
  attribute.needsUpdate = true;
}

/** Draws the first `count` of a mesh whose places, and colours if it has any, were written this frame. */
export function drawFront(mesh: InstancedMesh, count: number): void {
  mesh.count = count;
  sendFront(mesh.instanceMatrix, count);
  if (mesh.instanceColor !== null) sendFront(mesh.instanceColor, count);
}
