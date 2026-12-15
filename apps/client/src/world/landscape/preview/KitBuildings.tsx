/**
 * Lane 10's real buildings in the planting harness: each placement is
 * assembled by the kit's own assembler and drawn with the kit's own
 * materials, minus the kit's placeholder planting (its blob trees, their
 * trunks and its box hedges), because the planting library fills those
 * slots instead (`plantBuilding`). Harness only: in the game the kit and
 * the library meet the same way once Lane 10 hands its planting slots over.
 */

import { useEffect, useMemo } from 'react';
import { Mesh } from 'three';
import type { KitFamily } from '@roomate/content';
import type { AssembledBuilding, KitParts } from '@roomate/world';
import { bakeParts, mergeFamily, type FamilyBuffers } from '../../building/kit/geometry.ts';
import { kitMaterial } from '../../building/kit/materials.ts';
import { useKitEnvironment } from '../../building/kit/environment.ts';

/** The kit's own planting, which the library replaces. */
const PLANTING_FAMILIES: ReadonlySet<KitFamily> = new Set(['hedge', 'foliage']);

/** A building's parts without its placeholder trees and hedges. */
export function withoutPlaceholderPlanting(building: AssembledBuilding): KitParts {
  const trees = building.planting.filter((slot) => slot.kind === 'tree');
  const isTrunk = (x: number, z: number): boolean =>
    trees.some(
      (slot) =>
        x >= slot.bounds.minX &&
        x <= slot.bounds.maxX &&
        z >= slot.bounds.minZ &&
        z <= slot.bounds.maxZ,
    );
  const { parts } = building;
  return {
    boxes: parts.boxes.filter((part) => !PLANTING_FAMILIES.has(part.family)),
    cylinders: parts.cylinders.filter(
      (part) => !PLANTING_FAMILIES.has(part.family) && !isTrunk(part.x, part.z),
    ),
    blobs: parts.blobs.filter((part) => !PLANTING_FAMILIES.has(part.family)),
    quads: parts.quads.filter((part) => !PLANTING_FAMILIES.has(part.family)),
    prisms: parts.prisms ?? [],
  };
}

export function KitBuildings({
  buildings,
  night,
}: {
  readonly buildings: readonly AssembledBuilding[];
  readonly night: number;
}): React.JSX.Element {
  useKitEnvironment(night);
  const meshes = useMemo(() => {
    const byFamily = new Map<KitFamily, FamilyBuffers[]>();
    for (const building of buildings) {
      for (const [family, buffers] of bakeParts(withoutPlaceholderPlanting(building))) {
        byFamily.set(family, [...(byFamily.get(family) ?? []), buffers]);
      }
    }
    return [...byFamily.entries()].map(
      ([family, buffers]) => new Mesh(mergeFamily(family, buffers), kitMaterial(family)),
    );
  }, [buildings]);
  useEffect(() => () => meshes.forEach((mesh) => mesh.geometry.dispose()), [meshes]);
  return (
    <group>
      {meshes.map((mesh) => (
        <primitive key={mesh.uuid} object={mesh} />
      ))}
    </group>
  );
}
