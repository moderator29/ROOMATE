/**
 * Small building blocks for the station: many boxes (or cylinders) in one
 * draw call, and a slab with a texture repeated at its real size.
 */

import { useLayoutEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  Matrix4,
  Quaternion,
  Euler,
  Vector3,
  type BufferGeometry,
  type InstancedMesh,
  type Material,
  type Texture,
} from 'three';

/** One instance: centre, size, and a turn about the vertical. */
export interface Piece {
  readonly at: readonly [number, number, number];
  readonly size: readonly [number, number, number];
  readonly turn?: number;
  /** A tilt about x, for raking struts and stair strings. */
  readonly tilt?: number;
}

const UNIT_BOX = new BoxGeometry(1, 1, 1);
const UNIT_ROD = new CylinderGeometry(0.5, 0.5, 1, 12);
const UNIT_BALL = new IcosahedronGeometry(0.5, 2);

interface ManyProps {
  readonly pieces: readonly Piece[];
  readonly material: Material;
  readonly shape?: 'box' | 'rod' | 'ball';
  readonly castShadow?: boolean;
  readonly receiveShadow?: boolean;
}

/** Every piece in one instanced mesh: one draw call however many there are. */
export function Many({
  pieces,
  material,
  shape = 'box',
  castShadow = true,
  receiveShadow = true,
}: ManyProps): React.JSX.Element | null {
  const ref = useRef<InstancedMesh>(null);
  const geometry: BufferGeometry =
    shape === 'rod' ? UNIT_ROD : shape === 'ball' ? UNIT_BALL : UNIT_BOX;
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (mesh === null) return;
    const m = new Matrix4();
    const q = new Quaternion();
    const e = new Euler();
    const p = new Vector3();
    const s = new Vector3();
    pieces.forEach((piece, i) => {
      e.set(piece.tilt ?? 0, piece.turn ?? 0, 0, 'YXZ');
      q.setFromEuler(e);
      p.set(...piece.at);
      s.set(...piece.size);
      m.compose(p, q, s);
      mesh.setMatrixAt(i, m);
    });
    mesh.count = pieces.length;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [pieces]);
  if (pieces.length === 0) return null;
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, pieces.length]}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    />
  );
}

interface SlabProps {
  /** Centre of the top face. */
  readonly at: readonly [number, number, number];
  readonly width: number;
  readonly depth: number;
  readonly thickness?: number;
  readonly material: Material;
  /** Metres one repeat of the texture covers. */
  readonly tile?: number;
  readonly map?: Texture | null;
}

/** A level slab whose texture repeats at real scale. */
export function Slab({
  at,
  width,
  depth,
  thickness = 0.2,
  material,
  tile = 4.8,
  map = null,
}: SlabProps): React.JSX.Element {
  const own = useMemo(() => {
    if (map === null) return material;
    const copy = material.clone();
    const repeated = map.clone();
    repeated.repeat.set(width / tile, depth / tile);
    repeated.needsUpdate = true;
    (copy as Material & { map: Texture | null }).map = repeated;
    return copy;
  }, [material, map, width, depth, tile]);
  return (
    <mesh
      position={[at[0], at[1] - thickness / 2, at[2]]}
      material={own}
      receiveShadow
      castShadow={thickness > 0.3}
    >
      <boxGeometry args={[width, thickness, depth]} />
    </mesh>
  );
}
