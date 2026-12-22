/**
 * Sends pictures to the graphics card ahead of the frame that needs them, a
 * few milliseconds' worth at a time. Left to the first draw, everything a
 * model wears is sent in one frame, and that frame stands still.
 */

import { type Material, type Mesh, type Object3D, Texture, type WebGLRenderer } from 'three';

/** Milliseconds of one frame spent sending. */
const BUDGET_MS = 10;

/** Every texture the materials under `root` hold themselves: not one only their shader code knows. Hidden parts are left out. */
export function texturesUnder(root: Object3D): Texture[] {
  const found = new Set<Texture>();
  const look = (object: Object3D): void => {
    const worn = (object as Mesh).material as Material | Material[] | undefined;
    if (worn === undefined) return;
    for (const material of Array.isArray(worn) ? worn : [worn]) {
      for (const value of Object.values(material) as unknown[]) {
        if (!(value instanceof Texture)) continue;
        const texture = value as Texture;
        if (!texture.isRenderTargetTexture) found.add(texture);
      }
    }
  };
  /* The root itself may be the thing being kept hidden until this is done. */
  look(root);
  for (const child of root.children) child.traverseVisible(look);
  return [...found];
}

/** Sends from the end of `queue` until this frame's share is spent. True once it is empty. */
export function sendSome(gl: WebGLRenderer, queue: Texture[], now: number): boolean {
  while (queue.length > 0) {
    const next = queue.pop();
    if (next !== undefined && next.image !== null && next.version > 0) gl.initTexture(next);
    if (performance.now() - now > BUDGET_MS) return queue.length === 0;
  }
  return true;
}
