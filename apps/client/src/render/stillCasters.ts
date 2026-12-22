/**
 * Which shadow casters never move: buildings, kerbs, furniture.
 *
 * Whatever draws one hands its mesh to `stillCaster`; `StillShadows.ts`
 * keeps their part of the sun's shadow map between frames. Nothing else
 * changes for the mesh, and where no scene keeps still shadows it casts as
 * it always did. Never register something that moves, bends or dissolves:
 * its shadow would stay where it was.
 */

import type { InstancedMesh, Mesh, Object3D } from 'three';

const casters = new Set<Mesh>();
let version = 0;

/** A ref callback for a mesh that casts and never moves. Meshes that do not cast are let be. */
export function stillCaster(mesh: Mesh | null): (() => void) | undefined {
  if (mesh === null || !mesh.castShadow) return undefined;
  casters.add(mesh);
  version += 1;
  return () => {
    casters.delete(mesh);
    mesh.castShadow = true;
    version += 1;
  };
}

/** Moves on whenever a caster comes or goes. */
export function casterVersion(): number {
  return version;
}

const rootOf = (object: Object3D): Object3D => {
  let top = object;
  while (top.parent !== null) top = top.parent;
  return top;
};

/** The casters standing in this scene. */
export function castersIn(scene: Object3D): readonly Mesh[] {
  return [...casters].filter((mesh) => rootOf(mesh) === scene);
}

export function shownIn(object: Object3D): boolean {
  for (let at: Object3D | null = object; at !== null; at = at.parent) if (!at.visible) return false;
  return true;
}

/**
 * One number for how these casters look to the sun: it changes when one is
 * hidden, swaps its geometry or has its copies written again.
 */
export function casterSignature(meshes: readonly Mesh[]): number {
  let hash = meshes.length;
  for (const mesh of meshes) {
    const copies = (mesh as InstancedMesh).isInstancedMesh
      ? (mesh as InstancedMesh).instanceMatrix.version + 1
      : 0;
    hash = Math.imul(hash ^ mesh.geometry.id, 16777619);
    hash = Math.imul(hash ^ (copies * 2 + (shownIn(mesh) ? 1 : 0)), 16777619);
  }
  return hash;
}
