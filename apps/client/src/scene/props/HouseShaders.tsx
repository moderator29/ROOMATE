/**
 * What the home's late pieces will be drawn with, drawn once before the door
 * opens: a triangle without a size in each of the family's materials
 * (`houseFamily.ts`), solid and as it fades in. A phone finishes a shader
 * where it is first drawn with, and stands still while it does; done here,
 * a lamp landing in the middle of a walk finds everything ready.
 *
 * The triangles stay in the scene, hidden: a shader nobody wears is let go.
 */

import { useEffect, useMemo, useState } from 'react';
import { BufferGeometry, Float32BufferAttribute, Mesh, MeshStandardMaterial } from 'three';
import { useWorldLoad } from '../../perf/worldLoad.ts';
import { stillCaster } from '../../render/stillCasters.ts';
import { seeThrough } from '../arriveSwap.ts';
import { takeSeat } from '../seatDent.ts';
import { houseMaterial } from './houseFamily.ts';

function kinds(): MeshStandardMaterial[] {
  const solid = houseMaterial(new MeshStandardMaterial());
  const seat = houseMaterial(new MeshStandardMaterial());
  takeSeat(seat);
  const glowing = houseMaterial(new MeshStandardMaterial());
  glowing.emissiveMap = glowing.map;
  const leaf = houseMaterial(new MeshStandardMaterial());
  leaf.alphaTest = 0.4;
  const glass = houseMaterial(new MeshStandardMaterial({ transparent: true, depthWrite: false }));
  return [solid, seat, glowing, leaf, glass];
}

function speck(): BufferGeometry {
  const nothing = new BufferGeometry();
  nothing.setAttribute('position', new Float32BufferAttribute(new Float32Array(9), 3));
  nothing.setAttribute('normal', new Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  nothing.setAttribute('uv', new Float32BufferAttribute(new Float32Array(6), 2));
  return nothing;
}

export function HouseShaders(): React.JSX.Element {
  const ready = useWorldLoad((state) => state.stage === 'ready');
  /* Once is enough: a door opened later does not bring them back into the picture. */
  const [drawn, setDrawn] = useState(false);
  useEffect(() => {
    if (ready) setDrawn(true);
  }, [ready]);
  const { geometry, own, meshes } = useMemo(() => {
    const shape = speck();
    const own = kinds().map((material) => new Mesh(shape, material));
    const fading = own.flatMap((mesh) => seeThrough(mesh).flatMap(({ clones }) => clones));
    const all = [...own, ...fading.map((material) => new Mesh(shape, material))];
    for (const mesh of own) mesh.castShadow = true;
    for (const mesh of all) {
      mesh.frustumCulled = false;
      mesh.receiveShadow = true;
    }
    return { geometry: shape, own, meshes: all };
  }, []);
  /* Furniture throws its shadow into the kept map, whose shaders are its own (`StillShadows.ts`). */
  useEffect(() => {
    const releases = own.map(stillCaster);
    return () => {
      for (const release of releases) release?.();
    };
  }, [own]);
  useEffect(
    () => () => {
      geometry.dispose();
      for (const { material } of meshes) material.dispose();
    },
    [geometry, meshes],
  );
  return (
    <group name="house-shaders" visible={!drawn}>
      {meshes.map((mesh) => (
        <primitive key={mesh.uuid} object={mesh} />
      ))}
    </group>
  );
}
