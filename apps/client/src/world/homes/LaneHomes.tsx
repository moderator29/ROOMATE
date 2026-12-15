/**
 * The homes on a Leafy Modern lane, drawn with the building kit.
 *
 * The same bake the kit uses everywhere (one draw call per family for the
 * whole lane), without the kit's stand-in trees and hedges, which the
 * planting library fills instead, and with shadows on: the cantilevers
 * shade the front doors and the trees dapple the facades. The lots' lawns
 * are laid in the lane's own grass, so a front garden and a verge are one
 * turf.
 */

import { useEffect, useMemo } from 'react';
import { Mesh, type Material } from 'three';
import type { KitFamily } from '@roomate/content';
import type { LaneHome } from '@roomate/world';
import { bakeParts, mergeFamily, type FamilyBuffers } from '../building/kit/geometry.ts';
import { kitMaterial, setKitTime } from '../building/kit/materials.ts';
import { useKitEnvironment } from '../building/kit/environment.ts';
import { withoutPlaceholderPlanting } from '../landscape/preview/KitBuildings.tsx';

/** Families that cast no shadow: light passes through them, or they are the light. */
const NO_SHADOW: ReadonlySet<KitFamily> = new Set([
  'glass',
  'interior',
  'lamp',
  'water',
  'paint',
  'lawn',
]);

export function LaneHomes({
  homes,
  night,
  hour,
  lawn,
}: {
  readonly homes: readonly LaneHome[];
  readonly night: number;
  readonly hour: number;
  /** The lane's grass, for the lots' lawns. */
  readonly lawn: Material;
}): React.JSX.Element {
  useKitEnvironment(night);
  useEffect(() => setKitTime(night, hour), [night, hour]);

  const meshes = useMemo(() => {
    const byFamily = new Map<KitFamily, FamilyBuffers[]>();
    for (const home of homes) {
      for (const [family, buffers] of bakeParts(withoutPlaceholderPlanting(home.building))) {
        byFamily.set(family, [...(byFamily.get(family) ?? []), buffers]);
      }
    }
    return [...byFamily.entries()].map(([family, buffers]) => {
      const mesh = new Mesh(
        mergeFamily(family, buffers),
        family === 'lawn' ? lawn : kitMaterial(family),
      );
      mesh.name = `lane-${family}`;
      mesh.castShadow = !NO_SHADOW.has(family);
      mesh.receiveShadow = family !== 'lamp' && family !== 'interior';
      mesh.renderOrder = family === 'glass' || family === 'water' ? 2 : 0;
      return mesh;
    });
  }, [homes, lawn]);
  useEffect(() => () => meshes.forEach((mesh) => mesh.geometry.dispose()), [meshes]);

  return (
    <group name="lane-homes">
      {meshes.map((mesh) => (
        <primitive key={mesh.uuid} object={mesh} />
      ))}
    </group>
  );
}
