/**
 * The ground of Glasswharf Plaza: slabs in the street's own paving, so they
 * take its grain, its wet and its trodden snow, with the swept ways, the
 * drain and the covers over them. After dark the lamps, the kiosk and the
 * lit fronts throw their light on it. Three draws at the most.
 */

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  Object3D,
  PlaneGeometry,
  type InstancedMesh,
} from 'three';
import { PLAZA_LIGHT_POOLS } from '@roomate/content';
import { materialForBatch } from '../districtMaterials.ts';
import { winterAsked } from '../winter/season.ts';
import { PlazaSnow } from './PlazaSnow.tsx';
import { FLOOR_Y, plazaFloorPieces, plazaSlabs } from './plazaFloor.ts';

const SLAB = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const LAMP = '#ffc67a';
const RINGS = [0, 0.3, 0.6, 1] as const;
const FADE = [1, 0.72, 0.28, 0] as const;
const AROUND = 24;

/** Every pool of light as one mesh: bright in the middle and gone at the rim. */
function poolGeometry(): BufferGeometry {
  const position: number[] = [];
  const colour: number[] = [];
  const index: number[] = [];
  const lamp = new Color(LAMP);
  for (const { x, z, radius, strength } of PLAZA_LIGHT_POOLS) {
    const base = position.length / 3;
    RINGS.forEach((ring, r) => {
      for (let k = 0; k <= AROUND; k += 1) {
        const turn = (k / AROUND) * Math.PI * 2;
        position.push(
          x + Math.cos(turn) * ring * radius,
          0.046,
          z + Math.sin(turn) * ring * radius,
        );
        const s = (FADE[r] ?? 0) * strength;
        colour.push(lamp.r * s, lamp.g * s, lamp.b * s);
      }
    });
    const across = AROUND + 1;
    for (let r = 0; r + 1 < RINGS.length; r += 1) {
      for (let k = 0; k < AROUND; k += 1) {
        const a = base + r * across + k;
        index.push(a, a + 1, a + across, a + 1, a + across + 1, a + across);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colour), 3));
  geometry.setIndex(index);
  return geometry;
}

export function PlazaFloor({ night }: { readonly night: boolean }): React.JSX.Element {
  const winter = winterAsked();
  const slabs = useMemo(plazaSlabs, []);
  const pieces = useMemo(() => plazaFloorPieces(winter), [winter]);
  const pools = useMemo(poolGeometry, []);
  const laid = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = laid.current;
    if (mesh === null) return;
    const at = new Object3D();
    slabs.forEach((slab, i) => {
      at.position.set(slab.x, slab.y + FLOOR_Y.slabs, slab.z);
      at.scale.set(slab.width, 1, slab.depth);
      at.updateMatrix();
      mesh.setMatrixAt(i, at.matrix);
      mesh.setColorAt(i, slab.colour);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [slabs]);
  useEffect(
    () => () => {
      pieces.dispose();
      pools.dispose();
    },
    [pieces, pools],
  );
  return (
    <>
      {winter ? <PlazaSnow /> : null}
      <instancedMesh
        ref={laid}
        visible={!winter}
        args={[SLAB, materialForBatch('paving'), slabs.length]}
        receiveShadow
      />
      <mesh geometry={pieces} receiveShadow>
        <meshStandardMaterial vertexColors roughness={0.62} />
      </mesh>
      {night ? (
        <mesh geometry={pools} renderOrder={2}>
          <meshBasicMaterial
            vertexColors
            transparent
            blending={AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      ) : null}
    </>
  );
}
