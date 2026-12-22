/**
 * The park's trees. Every one is a real tree at any distance:
 * their crowns are the first view's horizon and are seen again upside down
 * in the lake, where a flat card shows its fold. They cost little, because
 * past fifty metres each is the species' own lighter shape, and all of them
 * are one batch and one draw call.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BatchedMesh,
  Color,
  DoubleSide,
  Matrix4,
  MeshDepthMaterial,
  RGBADepthPacking,
} from 'three';
import type { SpeciesId } from '@roomate/content';
import type { PlantRecord } from '@roomate/world';
import { foliageAtlas } from '../landscape/foliageAtlas.ts';
import { plantMatrix, plantTint } from '../landscape/plantMatrix.ts';
import { builtSpecies } from '../landscape/plantShapes.ts';
import { plantMaterial } from '../landscape/windMaterial.ts';

/** Metres within which a tree wears all its leaves. */
const FULL = 30;
/** Metres the viewer walks between two looks at who is near. */
const AGAIN = 3;

export interface BankTreesProps {
  readonly trees: readonly PlantRecord[];
  readonly shadows: boolean;
  /** Bare, with snow along the limbs. */
  readonly winter: boolean;
}

export function BankTrees({ trees, shadows, winter }: BankTreesProps): React.JSX.Element {
  const made = useMemo(() => {
    const species = [...new Set(trees.map((tree) => tree.species))];
    let vertices = 0;
    let indices = 0;
    for (const id of species) {
      const built = builtSpecies(id, winter);
      for (const g of [built.near, built.mid]) {
        vertices += g.getAttribute('position').count;
        indices += g.getIndex()?.count ?? 0;
      }
    }
    const material = plantMaterial(foliageAtlas());
    const mesh = new BatchedMesh(trees.length, vertices, Math.max(3, indices), material);
    const shapes = new Map<SpeciesId, { readonly near: number; readonly mid: number }>();
    for (const id of species) {
      const built = builtSpecies(id, winter);
      shapes.set(id, { near: mesh.addGeometry(built.near), mid: mesh.addGeometry(built.mid) });
    }
    const matrix = new Matrix4();
    const colour = new Color();
    const slots = trees.flatMap((tree) => {
      const shape = shapes.get(tree.species);
      if (shape === undefined) return [];
      const id = mesh.addInstance(shape.mid);
      mesh.setMatrixAt(id, plantMatrix(tree, builtSpecies(tree.species, winter), matrix));
      mesh.setColorAt(id, plantTint(tree, colour));
      return [{ id, x: tree.x, z: tree.z, ...shape }];
    });
    mesh.sortObjects = false;
    mesh.frustumCulled = false;
    mesh.castShadow = shadows;
    mesh.name = 'green-bank-trees';
    mesh.customDepthMaterial = new MeshDepthMaterial({
      depthPacking: RGBADepthPacking,
      map: foliageAtlas(),
      alphaTest: 0.42,
      side: DoubleSide,
    });
    return { mesh, material, slots };
  }, [trees, shadows, winter]);
  useEffect(
    () => () => {
      made.mesh.dispose();
      made.mesh.customDepthMaterial?.dispose();
      made.material.dispose();
    },
    [made],
  );
  const last = useRef<{ x: number; z: number } | null>(null);
  useFrame(({ camera }) => {
    const { x, z } = camera.position;
    if (last.current !== null && Math.hypot(x - last.current.x, z - last.current.z) < AGAIN) return;
    last.current = { x, z };
    for (const slot of made.slots) {
      const near = Math.hypot(slot.x - x, slot.z - z) < FULL;
      made.mesh.setGeometryIdAt(slot.id, near ? slot.near : slot.mid);
    }
  });
  return <primitive object={made.mesh} />;
}
