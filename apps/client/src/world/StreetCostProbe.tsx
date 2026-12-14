/**
 * Where a street's triangles come from, behind `?debug=1` only.
 *
 * `window.__roomateBudget.sample()` says how many triangles a frame draws;
 * this says which things draw them. It walks the scene once and sums each
 * visible mesh's triangles (times its instances), grouped by the nearest
 * named ancestor, and marks the groups that also cast a shadow, because a
 * caster is drawn again in the shadow pass. The street-cost spec reads it
 * so a budget overrun names its culprit instead of a total.
 */

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import type { InstancedMesh, Mesh, Object3D } from 'three';
import { debugEnabled } from '../perf/stats.ts';

export interface StreetCostGroup {
  readonly name: string;
  readonly triangles: number;
  readonly meshes: number;
  readonly casters: number;
}

declare global {
  interface Window {
    __roomateStreetCost?: (top?: number) => readonly StreetCostGroup[];
  }
}

function trianglesOf(mesh: Mesh): number {
  const geometry = mesh.geometry;
  const count = geometry.index?.count ?? geometry.getAttribute('position')?.count ?? 0;
  const instances = (mesh as InstancedMesh).isInstancedMesh ? (mesh as InstancedMesh).count : 1;
  return Math.floor(count / 3) * instances;
}

/** The nearest named ancestor, or what the mesh is made of when none is. */
function groupName(mesh: Mesh): string {
  let at: Object3D | null = mesh;
  while (at !== null) {
    if (at.name !== '') return at.name;
    at = at.parent;
  }
  const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  const made = material === undefined ? '' : material.name || material.type;
  return `${mesh.type}:${mesh.geometry.type}:${made}`;
}

function visible(object: Object3D): boolean {
  let at: Object3D | null = object;
  while (at !== null) {
    if (!at.visible) return false;
    at = at.parent;
  }
  return true;
}

export function StreetCostProbe(): null {
  const scene = useThree((state) => state.scene);
  useEffect(() => {
    if (!debugEnabled()) return undefined;
    const probe = (top = 20): readonly StreetCostGroup[] => {
      const groups = new Map<string, { triangles: number; meshes: number; casters: number }>();
      scene.traverse((object) => {
        if (!(object as Mesh).isMesh || !visible(object)) return;
        /* `isMesh` is three's own type tag: this object is a mesh. */
        const mesh = object as Mesh;
        const name = groupName(mesh);
        const group = groups.get(name) ?? { triangles: 0, meshes: 0, casters: 0 };
        const triangles = trianglesOf(mesh);
        group.triangles += triangles;
        group.meshes += 1;
        if (mesh.castShadow) group.casters += triangles;
        groups.set(name, group);
      });
      return [...groups.entries()]
        .map(([name, group]) => ({ name, ...group }))
        .sort((a, b) => b.triangles - a.triangles)
        .slice(0, top);
    };
    window.__roomateStreetCost = probe;
    return () => {
      if (window.__roomateStreetCost === probe) delete window.__roomateStreetCost;
    };
  }, [scene]);
  return null;
}
