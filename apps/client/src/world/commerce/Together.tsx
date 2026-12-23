/**
 * Many small still pieces drawn as a few.
 *
 * A front, a lobby or a kiosk is written as many small meshes because that is
 * how it is read and checked; drawn that way each is a call. Once its children
 * have laid themselves out, this gathers every plain one into one geometry per
 * look, each piece keeping its own colour in the vertices, and hides the
 * originals. Left alone: whatever carries a picture, is instanced or is
 * skinned. Their shadows never move, so they are kept between frames
 * (`stillCasters.ts`).
 */

import { useLayoutEffect, useRef, useState } from 'react';
import {
  BufferAttribute,
  Color,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SkinnedMesh,
  type BufferGeometry,
  type Group,
  type Object3D,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { stillCaster } from '../../render/stillCasters.ts';

type Plain = MeshStandardMaterial | MeshBasicMaterial;

const KEPT = new Set(['position', 'normal', 'color']);

function plainOf(object: Object3D): { readonly mesh: Mesh; readonly material: Plain } | null {
  if (!(object instanceof Mesh)) return null;
  if (object instanceof InstancedMesh || object instanceof SkinnedMesh) return null;
  const material: unknown = object.material;
  if (!(material instanceof MeshStandardMaterial || material instanceof MeshBasicMaterial))
    return null;
  return material.map === null ? { mesh: object as Mesh, material } : null;
}

/** What has to agree for two pieces to be one draw: all but their colour and their polish. */
function lookOf({ mesh, material }: { readonly mesh: Mesh; readonly material: Plain }): string {
  const glow =
    material instanceof MeshStandardMaterial && material.emissiveIntensity > 0
      ? `${material.emissive.getHexString()} ${material.emissiveIntensity.toFixed(2)}`
      : '';
  return [
    material.type,
    material.toneMapped,
    material.transparent,
    material.opacity,
    material.blending,
    glow,
    mesh.castShadow,
    mesh.userData.roomateNoSnow === true,
    mesh.renderOrder,
  ].join('|');
}

/** One piece in the group's own frame, its colour in its vertices, without an index. */
export function painted(geometry: BufferGeometry, place: Matrix4, colour: Color): BufferGeometry {
  const flat = geometry.index === null ? geometry.clone() : geometry.toNonIndexed();
  const own = flat.getAttribute('color') as BufferAttribute | undefined;
  const count = flat.getAttribute('position').count;
  const colours = new Float32Array(count * 3);
  const at = new Color();
  for (let i = 0; i < count; i += 1) {
    if (own === undefined) at.copy(colour);
    else at.setRGB(own.getX(i), own.getY(i), own.getZ(i)).multiply(colour);
    at.toArray(colours, i * 3);
  }
  for (const name of Object.keys(flat.attributes)) if (!KEPT.has(name)) flat.deleteAttribute(name);
  flat.setAttribute('color', new BufferAttribute(colours, 3));
  flat.clearGroups();
  return flat.applyMatrix4(place);
}

interface Gathered {
  readonly look: string;
  readonly geometry: BufferGeometry;
  readonly material: Plain;
  readonly casts: boolean;
  readonly indoors: boolean;
  readonly order: number;
}

export function Together({
  when,
  children,
}: {
  /** What the children's looks hang on (day or night): they are gathered again when it changes. */
  readonly when: unknown;
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const root = useRef<Group>(null);
  const [gathered, setGathered] = useState<readonly Gathered[]>([]);

  useLayoutEffect(() => {
    const group = root.current;
    if (group === null) return undefined;
    group.updateWorldMatrix(true, true);
    const home = group.matrixWorld.clone().invert();
    const place = new Matrix4();
    const byLook = new Map<string, { mesh: Mesh; material: Plain; parts: BufferGeometry[] }>();
    const hidden: Mesh[] = [];
    group.traverse((object) => {
      const plain = plainOf(object);
      if (plain === null) return;
      const { mesh, material } = plain;
      const look = lookOf(plain);
      const one = byLook.get(look) ?? { mesh, material, parts: [] };
      byLook.set(look, one);
      place.multiplyMatrices(home, mesh.matrixWorld);
      one.parts.push(painted(mesh.geometry, place, material.color));
      hidden.push(mesh);
    });
    const made = [...byLook].map(([look, { mesh, material, parts }]): Gathered => {
      const geometry = mergeGeometries(parts);
      for (const part of parts) part.dispose();
      const worn = material.clone();
      worn.color.set('#ffffff');
      worn.vertexColors = true;
      /* The snow is put on this one afresh (`snowCover.ts`), whatever the first of them had. */
      delete worn.userData.roomateSnow;
      return {
        look,
        geometry,
        material: worn,
        casts: mesh.castShadow,
        indoors: mesh.userData.roomateNoSnow === true,
        order: mesh.renderOrder,
      };
    });
    for (const mesh of hidden) mesh.visible = false;
    setGathered(made);
    return () => {
      for (const mesh of hidden) mesh.visible = true;
      for (const { geometry, material } of made) {
        geometry.dispose();
        material.dispose();
      }
    };
  }, [when]);

  return (
    <>
      <group ref={root}>{children}</group>
      {gathered.map(({ look, geometry, material, casts, indoors, order }) => (
        <mesh
          key={`${String(when)}:${look}`}
          ref={casts ? stillCaster : null}
          geometry={geometry}
          material={material}
          castShadow={casts}
          receiveShadow={!(material instanceof MeshBasicMaterial)}
          renderOrder={order}
          userData-roomateNoSnow={indoors}
        />
      ))}
    </>
  );
}
