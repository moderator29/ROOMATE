/**
 * Draws a subtree of fixed parts as one mesh per look, in the subtree's
 * own space, so it can sit inside something that moves (a tram car) as well
 * as on the ground (the halt, the beach bar).
 *
 * `world/activity/MergeStatic.tsx` bakes into world space, which is right
 * for a building and wrong for a car. This bakes each part relative to the
 * merge's own group and draws the batches beside it, under the same parent.
 * Instanced meshes, and anything marked `userData.live` (a part that moves
 * or changes on its own, like a crossing's boom), are left as they are.
 */

import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  BufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  type BufferGeometry,
  type Group,
  type Material,
  Vector3,
  type Object3D,
} from 'three';
import { fuseGeometry } from '../../scene/mergeParts.ts';

interface Batch {
  readonly material: Material;
  readonly geometry: BufferGeometry;
  readonly castShadow: boolean;
  readonly receiveShadow: boolean;
}

/**
 * Which batch a part's material joins. Parts written with their own inline
 * material of the same colour and finish are one material to the eye, so
 * standard materials are matched on what they look like; anything else on
 * the material itself.
 */
function look(material: Material): string {
  if (!(material instanceof MeshStandardMaterial) || material.type !== 'MeshStandardMaterial') {
    return material.uuid;
  }
  const m = material;
  return [
    m.color.getHexString(),
    m.emissive.getHexString(),
    m.emissiveIntensity,
    m.roughness,
    m.metalness,
    m.map?.uuid ?? '',
    m.emissiveMap?.uuid ?? '',
    m.normalMap?.uuid ?? '',
    m.roughnessMap?.uuid ?? '',
    m.alphaMap?.uuid ?? '',
    m.side,
    m.transparent,
    m.opacity,
    m.alphaTest,
    m.vertexColors,
    m.flatShading,
    m.envMapIntensity,
    m.depthWrite,
    m.toneMapped,
  ].join('|');
}

/** One attribute layout for every part of a batch: position, normal, uv, and colour where the material reads it. */
function uniform(geometry: BufferGeometry, colours: boolean): BufferGeometry {
  const count = geometry.getAttribute('position').count;
  for (const name of Object.keys(geometry.attributes)) {
    if (
      name !== 'position' &&
      name !== 'normal' &&
      name !== 'uv' &&
      !(colours && name === 'color')
    ) {
      geometry.deleteAttribute(name);
    }
  }
  if (geometry.getAttribute('normal') === undefined) geometry.computeVertexNormals();
  if (geometry.getAttribute('uv') === undefined) {
    geometry.setAttribute('uv', new BufferAttribute(new Float32Array(count * 2), 2));
  }
  if (colours && geometry.getAttribute('color') === undefined) {
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  }
  geometry.morphAttributes = {};
  return geometry;
}

/** True if this part, or a group it is in, moves on its own. */
function live(object: Object3D, root: Object3D): boolean {
  for (let o: Object3D | null = object; o !== null && o !== root; o = o.parent) {
    if (o.userData['live'] === true) return true;
  }
  return false;
}

export function MergeLocal({
  children,
  cell,
}: {
  readonly children: ReactNode;
  /**
   * Cut the batches into strips this many metres long along x, so a long
   * place (a seafront town) is culled strip by strip instead of drawn whole
   * whichever way the camera looks. Leave out to keep one batch per look.
   */
  readonly cell?: number;
}): React.JSX.Element {
  const source = useRef<Group>(null);
  const [batches, setBatches] = useState<readonly Batch[]>([]);
  /* Baked once at mount: the strip length is the one the merge was made with. */
  const cellAtMount = useRef(cell);

  useLayoutEffect(() => {
    const root = source.current;
    if (root === null) return undefined;
    root.updateWorldMatrix(true, true);
    const toLocal = new Matrix4().copy(root.matrixWorld).invert();
    const parts = new Map<
      string,
      { material: Material; geometries: BufferGeometry[]; cast: boolean; receive: boolean }
    >();
    const relative = new Matrix4();
    const centre = new Vector3();
    root.traverse((child) => {
      if (!(child instanceof Mesh) || child instanceof InstancedMesh) return;
      if (!child.visible || live(child, root)) return;
      /* `instanceof Mesh` narrows to the untyped default; this is the shape every Mesh has. */
      const mesh = child as Mesh<BufferGeometry, Material | Material[]>;
      const material = mesh.material;
      if (Array.isArray(material)) return;
      /* Casters and non-casters apart, so the shadow pass draws only what casts. */
      const strip =
        cellAtMount.current === undefined
          ? 0
          : Math.floor(centre.setFromMatrixPosition(child.matrixWorld).x / cellAtMount.current);
      const key = `${look(material)}|${String(child.castShadow)}|${String(strip)}`;
      const geometry = mesh.geometry.clone();
      geometry.applyMatrix4(relative.multiplyMatrices(toLocal, child.matrixWorld));
      /* Merging needs one attribute layout: drop the index so boxes and planes agree. */
      const flat = geometry.index === null ? geometry : geometry.toNonIndexed();
      if (flat !== geometry) geometry.dispose();
      const entry = parts.get(key) ?? { material, geometries: [], cast: false, receive: false };
      entry.geometries.push(uniform(flat, material.vertexColors));
      entry.cast ||= child.castShadow;
      entry.receive ||= child.receiveShadow;
      parts.set(key, entry);
      child.visible = false;
    });
    const made: Batch[] = [];
    for (const entry of parts.values()) {
      made.push({
        material: entry.material,
        geometry: fuseGeometry(entry.geometries),
        castShadow: entry.cast,
        receiveShadow: entry.receive,
      });
    }
    setBatches(made);
    return () => {
      for (const batch of made) batch.geometry.dispose();
    };
  }, []);

  return (
    <>
      <group ref={source}>{children}</group>
      {batches.map((batch, i) => (
        <mesh
          key={`merged-${String(i)}`}
          geometry={batch.geometry}
          material={batch.material}
          castShadow={batch.castShadow}
          receiveShadow={batch.receiveShadow}
        />
      ))}
    </>
  );
}
