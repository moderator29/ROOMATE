/**
 * Which shadow casters never move: buildings, kerbs, furniture.
 *
 * Whatever draws one hands its mesh to `stillCaster`; `StillShadows.ts`
 * keeps their part of the sun's shadow map between frames. Nothing else
 * changes for the mesh, and where no scene keeps still shadows it casts as
 * it always did. Never register something that moves, bends or dissolves:
 * its shadow would stay where it was.
 */

import type { BatchedMesh, InstancedMesh, Material, Mesh, Object3D, SkinnedMesh } from 'three';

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

/** What makes a shadow's shader another one: what is cut out of it, and how its points are moved. */
function shadowKind(mesh: Mesh): string {
  const worn = mesh.material;
  const material = (Array.isArray(worn) ? worn[0] : worn) as
    (Material & { readonly map?: unknown; readonly alphaMap?: unknown }) | undefined;
  const own = mesh.customDepthMaterial?.uuid;
  const cut = [Boolean(material?.map), Boolean(material?.alphaMap), (material?.alphaTest ?? 0) > 0];
  return [
    own ?? cut.join(),
    own === undefined ? material?.side : '',
    (mesh as InstancedMesh).isInstancedMesh,
    (mesh as BatchedMesh).isBatchedMesh,
    (mesh as SkinnedMesh).isSkinnedMesh,
  ].join(' ');
}

/** One that can be seen of every kind whose shadow has a shader of its own. */
export function oneOfEachShadow(meshes: readonly Mesh[]): readonly Mesh[] {
  const kinds = new Map<string, Mesh>();
  for (const mesh of meshes) {
    const kind = shadowKind(mesh);
    if (!kinds.has(kind) && shownIn(mesh)) kinds.set(kind, mesh);
  }
  return [...kinds.values()];
}
