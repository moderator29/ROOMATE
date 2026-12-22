/**
 * In bed, the part of him under the duvet is not drawn.
 *
 * A raccoon laid flat is as deep as he is round, and a duvet that cleared
 * every point of him stood over the bed like a loaf. Now the duvet follows
 * a lower copy of his shape (`duvet.ts`), and one clipping plane just under
 * its turned-back edge stops everything of him towards his feet from being
 * drawn, his shadow included. Nothing pokes through, and what shows is his
 * head and shoulders on the pillow with low hills of cloth over the rest.
 *
 * His own materials (the copies `ownMaterials` made) take the plane in
 * place. Worn things share one material per colour with every other
 * raccoon, so while he is in bed each of those is swapped for a copy of his
 * own, and put back when he gets up.
 */

import { type Material, Mesh, type Object3D, Plane, Vector3 } from 'three';

/**
 * Where "behind his back" starts, in the bed's frame: the side of his line
 * his back is on (+1 towards +x), a point behind his hips and one behind his head.
 */
export interface BehindHim {
  x: number;
  z: number;
  headX: number;
  headZ: number;
  side: number;
}

export interface BedClip {
  readonly plane: Plane;
  /** Behind his back: his tail, which cannot be laid down, is not drawn in bed. */
  readonly back: Plane;
  /** Shared materials swapped for his own copies while he is in bed: what was there, and what was put. */
  readonly swapped: Map<Mesh, { was: Material | Material[]; put: Material | Material[] }>;
  /** His own materials that carry the plane. */
  readonly clipped: Set<Material>;
}

export function createBedClip(): BedClip {
  return { plane: new Plane(), back: new Plane(), swapped: new Map(), clipped: new Set() };
}

function clip(material: Material, bed: BedClip): void {
  material.clippingPlanes = [bed.plane, bed.back];
  material.clipShadows = true;
  material.needsUpdate = true;
  bed.clipped.add(material);
}

function own(material: Material, bed: BedClip): Material {
  if (material.userData['ownedByRig'] === true || bed.clipped.has(material)) return material;
  const copy = material.clone();
  copy.userData['bedCopy'] = true;
  return copy;
}

/** Every mesh under `root` drawn with the plane: run again when meshes change under him. */
export function clipUnder(root: Object3D, bed: BedClip): void {
  root.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    const mesh = child as Mesh;
    const was: Material | Material[] = mesh.material;
    const list = Array.isArray(was) ? was : [was];
    if (list.every((m) => bed.clipped.has(m))) return;
    const mine = list.map((m) => own(m, bed));
    for (const m of mine) clip(m, bed);
    const put = Array.isArray(was) ? mine : (mine[0] ?? was);
    if (mine.some((m, i) => m !== list[i])) {
      /* The first thing it wore is what goes back; a later copy of a copy is only ours to drop. */
      bed.swapped.set(mesh, { was: bed.swapped.get(mesh)?.was ?? was, put });
    }
    mesh.material = put;
  });
}

const point = new Vector3();
const normal = new Vector3();

/**
 * The plane at `zCut` in `frame` (the rig's outer group, feet at +z, head
 * at -z): what is towards the head is drawn, what is towards the feet is not.
 */
export function placeBedClip(
  bed: BedClip,
  frame: Object3D,
  zCut: number,
  back: BehindHim,
): void {
  frame.updateWorldMatrix(true, false);
  point.set(0, 0, zCut).applyMatrix4(frame.matrixWorld);
  normal.set(0, 0, -1).transformDirection(frame.matrixWorld);
  bed.plane.setFromNormalAndCoplanarPoint(normal, point);
  /*
   * And behind his back, a line from behind his hips to behind his head:
   * what is beyond it on that side is not drawn.
   */
  const along = Math.hypot(back.headX - back.x, back.headZ - back.z) || 1;
  /* Square to that line, turned to point at his front. */
  const squareX = (back.headZ - back.z) / along;
  const squareZ = -(back.headX - back.x) / along;
  const front = squareX * -back.side >= 0 ? 1 : -1;
  point.set(back.x, 0, back.z).applyMatrix4(frame.matrixWorld);
  normal.set(squareX * front, 0, squareZ * front).transformDirection(frame.matrixWorld);
  bed.back.setFromNormalAndCoplanarPoint(normal, point);
}

/** Up again: his own materials lose the plane, the shared ones come back. */
export function releaseBedClip(bed: BedClip): void {
  for (const m of bed.clipped) {
    m.clippingPlanes = [];
    m.needsUpdate = true;
  }
  bed.clipped.clear();
  for (const [mesh, { was, put }] of bed.swapped) {
    /*
     * Only if it still wears what was put on it. A mesh given a material of
     * its own since (the rig's, when the model arrived with him already in
     * bed) keeps that one: put back, the older one was the see-through copy
     * a late model fades in with, and he got up invisible.
     */
    if (mesh.material === put) mesh.material = was;
    for (const m of Array.isArray(put) ? put : [put]) {
      if (m.userData['bedCopy'] === true && m.userData['ownedByRig'] !== true) m.dispose();
    }
  }
  bed.swapped.clear();
}
