/**
 * Draws a static subtree as one mesh per material.
 *
 * The shell is written as readable parts (a mullion, a beam, a light strip),
 * and three.js would draw every one of them on its own: well over a hundred
 * calls for walls that never move. Once mounted, this bakes every plain mesh
 * under it into its material's merged buffer, in world space, and hides the
 * originals. Instanced meshes are left alone; they are already one draw.
 */

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { InstancedMesh, Mesh, type BufferGeometry, type Group, type Material } from 'three';
import { fuseGeometry } from '../../scene/mergeParts.ts';

interface Batch {
  readonly material: Material;
  readonly geometry: BufferGeometry;
  readonly castShadow: boolean;
  readonly renderOrder: number;
}

export function MergeStatic({ children }: { readonly children: ReactNode }): React.JSX.Element {
  const source = useRef<Group>(null);
  const [batches, setBatches] = useState<readonly Batch[]>([]);

  useLayoutEffect(() => {
    const root = source.current;
    if (root === null) return undefined;
    root.updateWorldMatrix(true, true);
    const parts = new Map<
      Material,
      { geometries: BufferGeometry[]; cast: boolean; order: number }
    >();
    root.traverse((child) => {
      if (!(child instanceof Mesh) || child instanceof InstancedMesh) return;
      /* `instanceof Mesh` narrows to the untyped default; this is the shape every Mesh has. */
      const mesh = child as Mesh<BufferGeometry, Material | Material[]>;
      const key = mesh.material;
      if (Array.isArray(key)) return;
      const geometry = mesh.geometry.clone();
      geometry.applyMatrix4(child.matrixWorld);
      /* Merging needs one attribute layout: drop the index so boxes and planes agree. */
      const flat = geometry.index === null ? geometry : geometry.toNonIndexed();
      if (flat !== geometry) geometry.dispose();
      const entry = parts.get(key) ?? { geometries: [], cast: false, order: 0 };
      entry.geometries.push(flat);
      entry.cast ||= child.castShadow;
      entry.order = Math.max(entry.order, child.renderOrder);
      parts.set(key, entry);
      child.visible = false;
    });
    const made: Batch[] = [];
    for (const [material, entry] of parts) {
      made.push({
        material,
        geometry: fuseGeometry(entry.geometries),
        castShadow: entry.cast,
        renderOrder: entry.order,
      });
    }
    setBatches(made);
    return () => {
      for (const batch of made) batch.geometry.dispose();
    };
  }, []);

  return (
    <group>
      <group ref={source}>{children}</group>
      {batches.map((batch, i) => (
        <mesh
          key={`batch-${String(i)}`}
          geometry={batch.geometry}
          material={batch.material}
          castShadow={batch.castShadow}
          receiveShadow
          renderOrder={batch.renderOrder}
        />
      ))}
    </group>
  );
}
