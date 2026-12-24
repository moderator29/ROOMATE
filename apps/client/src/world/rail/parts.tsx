/**
 * Small building blocks for the station: many boxes (or cylinders) in one
 * draw call, and a slab with a texture repeated at its real size.
 */

import { REST } from '@roomate/content';
import { useLayoutEffect, useRef } from 'react';
import {
  BoxGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  PlaneGeometry,
  Matrix4,
  Quaternion,
  Euler,
  Vector3,
  type BufferGeometry,
  type InstancedMesh,
  type Material,
} from 'three';

/** One instance: centre, size, and a turn about the vertical. */
export interface Piece {
  readonly at: readonly [number, number, number];
  readonly size: readonly [number, number, number];
  readonly turn?: number;
  /** A tilt about x, for raking struts and stair strings. */
  readonly tilt?: number;
}

/** The one unit box every box part scales; `StaticBatch` gives its faces UVs in metres. */
export const UNIT_BOX = new BoxGeometry(1, 1, 1);
/** A unit plane facing +z, for signs and screens placed as pieces (size x and y; turn to face). */
export const UNIT_PLANE = new PlaneGeometry(1, 1);
const UNIT_ROD = new CylinderGeometry(0.5, 0.5, 1, 12);
const UNIT_BALL = new IcosahedronGeometry(0.5, 2);

interface ManyProps {
  readonly pieces: readonly Piece[];
  readonly material: Material;
  readonly shape?: 'box' | 'rod' | 'ball';
  /** A geometry of its own instead of a unit shape (a car roof): pieces then only place it. */
  readonly geometry?: BufferGeometry;
  readonly castShadow?: boolean;
  readonly receiveShadow?: boolean;
}

/** Every piece in one instanced mesh: one draw call however many there are. */
export function Many({
  pieces,
  material,
  shape = 'box',
  geometry: own,
  castShadow = true,
  receiveShadow = true,
}: ManyProps): React.JSX.Element | null {
  const ref = useRef<InstancedMesh>(null);
  const geometry: BufferGeometry =
    own ?? (shape === 'rod' ? UNIT_ROD : shape === 'ball' ? UNIT_BALL : UNIT_BOX);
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
  /** Its texture tiles in metres, as every surface does once batched. */
  readonly material: Material;
}

/** A level slab: a scaled unit box, so its texture tiles at real size once batched. */
export function Slab({
  at,
  width,
  depth,
  thickness = 0.2,
  material,
}: SlabProps): React.JSX.Element {
  return (
    <mesh
      geometry={UNIT_BOX}
      position={[at[0], at[1] - thickness / 2, at[2]]}
      scale={[width, thickness, depth]}
      material={material}
      receiveShadow
      castShadow={thickness > 0.3}
    />
  );
}

/** A station bench's parts: a steel frame and timber slats, kept apart so each takes its own material. */
export interface BenchParts {
  readonly frame: Piece[];
  readonly slats: Piece[];
}

/** Front slat to back slat, metres. */
export const BENCH_DEPTH_M = 0.42;

/**
 * One bench, facing +z, centred on (x, z): two end frames with armrests and
 * a rail under the seat, three seat slats and two back slats. The seat is at
 * the rule's height, which is where the people in `stationPeople` sit.
 */
export function addBench(into: BenchParts, x: number, z: number, length: number): void {
  const half = length / 2 - 0.06;
  const { cushionM: seat, armrestM: arm } = REST.seat.cut;
  const under = seat - 0.04;
  for (const end of [-half, half]) {
    into.frame.push({ at: [x + end, under / 2, z], size: [0.05, under, 0.42] });
    into.frame.push({ at: [x + end, arm - 0.02, z + 0.02], size: [0.06, 0.04, 0.44] });
    into.frame.push({
      at: [x + end, (under + arm - 0.04) / 2, z + 0.2],
      size: [0.04, arm - 0.04 - under, 0.04],
    });
    into.frame.push({ at: [x + end, seat + 0.2, z - 0.22], size: [0.04, 0.5, 0.04] });
  }
  into.frame.push({ at: [x, seat - 0.06, z - 0.05], size: [length - 0.1, 0.04, 0.05] });
  for (const dz of [-0.15, 0, 0.15]) {
    into.slats.push({ at: [x, seat - 0.02, z + dz], size: [length, 0.04, 0.12] });
  }
  for (const y of [seat + 0.19, seat + 0.37]) {
    into.slats.push({ at: [x, y, z - 0.23], size: [length, 0.12, 0.035] });
  }
}
