import { Color, Mesh, type Material, type Object3D } from 'three';
import { BED_NODES, REST } from '@roomate/content';
import type { DrapeGrid, DrapeMesh } from './duvet.ts';

/**
 * Beds that were slept in. A sleeper who gets up leaves his cover where he
 * pushed it, and it is kept here by the bed's object id, not by the bed's
 * mesh: a bed whose model is mounted again (a new detail level, the room
 * left and come back to) is still the bed somebody got out of.
 */

/** A cover as it was left: its cloth, how far up the bed its edge is, and the drape it was shaped from. */
export interface LeftCover {
  readonly mesh: Mesh;
  readonly up: number;
  readonly grid: DrapeGrid;
  readonly shaped: DrapeMesh;
}

const left = new Map<string, LeftCover>();
const beds = new Map<string, Object3D>();

function hideMade(root: Object3D): void {
  root.traverse((node) => {
    if (node.name === BED_NODES.duvet) node.visible = false;
  });
}

/**
 * The made duvet in the duvet's own colour (`REST.cover.colour`), so the
 * cover a sleeper pulls up is the same cloth as the one the bed was made
 * with. The duvet's meshes get materials of their own: the bed's frame and
 * pillow share theirs and stay as they are. Gives back what it made.
 */
function tintMade(root: Object3D): Material[] {
  const made: Material[] = [];
  const tone = new Color(REST.cover.colour);
  root.traverse((node) => {
    if (node.name !== BED_NODES.duvet) return;
    node.traverse((child) => {
      if (!(child instanceof Mesh)) return;
      const mesh = child as Mesh;
      const own = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).map((m) => {
        const copy = m.clone();
        if ('color' in copy && copy.color instanceof Color) copy.color.copy(tone);
        made.push(copy);
        return copy;
      });
      mesh.material = Array.isArray(mesh.material) ? own : (own[0] ?? mesh.material);
    });
  });
  return made;
}

/**
 * A piece of furniture's model is in the scene under `root`. If it is a bed
 * with a made duvet of its own, it is known from now until the returned
 * function is called, and if it was slept in it is shown that way.
 */
export function bedMounted(id: string, root: Object3D): () => void {
  if (root.getObjectByName(BED_NODES.duvet) === undefined) return () => undefined;
  beds.set(id, root);
  const tinted = tintMade(root);
  const cover = left.get(id);
  if (cover !== undefined) {
    hideMade(root);
    root.add(cover.mesh);
  }
  return () => {
    if (beds.get(id) === root) beds.delete(id);
    left.get(id)?.mesh.removeFromParent();
    for (const material of tinted) material.dispose();
  };
}

/** The id of the bed a node belongs to, if that bed is in the scene. */
export function bedIdOf(node: Object3D): string | null {
  for (let at: Object3D | null = node; at !== null; at = at.parent) {
    if (at.name !== '' && beds.get(at.name) === at) return at.name;
  }
  return null;
}

/** Leave a cover on a bed. Its mesh is placed in the room; it is moved into the bed's own frame. */
export function leaveCover(id: string, cover: LeftCover): void {
  left.set(id, cover);
  beds.get(id)?.attach(cover.mesh);
}

/** Take the cover a bed was left with, off the bed: the next sleeper's from here on. */
export function takeCover(id: string): LeftCover | null {
  const cover = left.get(id);
  if (cover === undefined) return null;
  left.delete(id);
  cover.mesh.removeFromParent();
  return cover;
}
