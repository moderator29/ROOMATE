/**
 * What whoever comes home late will be drawn with, drawn once before the
 * door opens, as `props/HouseShaders.tsx` does for the furniture: the cat's
 * coat, a raccoon fading in, and what he wears that no one here does yet.
 *
 * A raccoon's own shader is taken from one already in the room, face and
 * all, for every face is drawn by the same one (`face/faceMesh.ts`).
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  Bone,
  BoxGeometry,
  BufferAttribute,
  DoubleSide,
  type Material,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  Skeleton,
  SkinnedMesh,
} from 'three';
import { useWorldLoad } from '../perf/worldLoad.ts';
import { seeThrough } from './arriveSwap.ts';
import { WHITE } from './props/houseFamily.ts';

/** A triangle without a size, on one bone. */
function speck(): { readonly mesh: SkinnedMesh; readonly skeleton: Skeleton } {
  const shape = new BoxGeometry(0, 0, 0);
  const { count } = shape.getAttribute('position');
  shape.setAttribute('skinIndex', new BufferAttribute(new Uint8Array(count * 4), 4));
  const whole = new Float32Array(count * 4).map((_, i) => (i % 4 === 0 ? 1 : 0));
  shape.setAttribute('skinWeight', new BufferAttribute(whole, 4));
  shape.setAttribute('color', new BufferAttribute(new Float32Array(count * 3).fill(1), 3));
  const bone = new Bone();
  const skeleton = new Skeleton([bone]);
  const mesh = new SkinnedMesh(shape);
  mesh.bind(skeleton);
  return { mesh, skeleton };
}

/** The coat of somebody already here, or null until he is. */
function coatIn(scene: Object3D): Material | null {
  let found: Material | null = null;
  scene.traverse((object) => {
    if (found !== null || !(object instanceof SkinnedMesh)) return;
    const { geometry, material } = object as SkinnedMesh;
    if (Array.isArray(material) || geometry.getAttribute('roomateFace') === undefined) return;
    found = material;
  });
  return found;
}

/** Each of these solid, and as it fades in. */
function bothWays(shown: readonly Mesh[], mesh: (material: Material) => Mesh): Mesh[] {
  const fading = shown.flatMap((one) => seeThrough(one).flatMap(({ clones }) => clones));
  return [...shown, ...fading.map(mesh)];
}

export function CastShaders(): React.JSX.Element | null {
  const ready = useWorldLoad((state) => state.stage === 'ready');
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    if (ready) setDrawn(true);
  }, [ready]);

  const [coat, setCoat] = useState<Material | null>(null);
  const looking = useRef(true);
  useFrame(({ scene }) => {
    if (!looking.current || drawn) return;
    const found = coatIn(scene);
    if (found === null) return;
    looking.current = false;
    setCoat(found);
  });

  const made = useMemo(() => {
    if (coat === null) return null;
    const { mesh: body, skeleton } = speck();
    const skinned = (material: Material): Mesh => {
      const one = new SkinnedMesh(body.geometry, material);
      one.bind(skeleton, body.bindMatrix);
      return one;
    };
    const stiff = (material: Material): Mesh => new Mesh(body.geometry, material);
    const cat = new MeshStandardMaterial({ map: WHITE, side: DoubleSide });
    const fur = skinned(coat);
    const meshes = [
      skinned(cat),
      /* His own coat is only copied from: it is his, and is let go with him. */
      ...bothWays([fur], skinned).filter((one) => one !== fur),
      ...bothWays(
        [new MeshStandardMaterial(), new MeshStandardMaterial({ vertexColors: true })].map(stiff),
        stiff,
      ),
    ];
    for (const one of meshes) one.frustumCulled = false;
    return { body, skeleton, meshes };
  }, [coat]);

  useEffect(
    () => () => {
      if (made === null) return;
      made.body.geometry.dispose();
      made.skeleton.dispose();
      for (const { material } of made.meshes)
        for (const one of Array.isArray(material) ? material : [material]) one.dispose();
    },
    [made],
  );

  if (made === null) return null;
  return (
    <group name="cast-shaders" visible={!drawn}>
      {made.meshes.map((mesh) => (
        <primitive key={mesh.uuid} object={mesh} />
      ))}
    </group>
  );
}
