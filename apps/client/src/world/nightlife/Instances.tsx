/**
 * One shape, many places, one draw call.
 *
 * Every repeated thing in the quarter (lamp columns, bollards, tree trunks,
 * chairs, every bulb on the street) is drawn through this, from a list of
 * placements worked out once.
 */

import { useLayoutEffect, useRef } from 'react';
import { Color, Euler, Matrix4, Quaternion, Vector3 } from 'three';
import type { BufferGeometry, InstancedMesh, Material } from 'three';

export interface Placement {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Turn about Y, radians. */
  readonly ry?: number;
  /** Turn about X and Z, radians, for a lean or a tilt. */
  readonly rx?: number;
  readonly rz?: number;
  readonly sx?: number;
  readonly sy?: number;
  readonly sz?: number;
  /** A colour of its own, multiplied with the material's. */
  readonly colour?: string;
}

const euler = new Euler();
const quaternion = new Quaternion();
const position = new Vector3();
const scale = new Vector3();
const matrix = new Matrix4();
const tint = new Color();

export function writePlacement(mesh: InstancedMesh, index: number, p: Placement): void {
  euler.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0);
  quaternion.setFromEuler(euler);
  position.set(p.x, p.y, p.z);
  scale.set(p.sx ?? 1, p.sy ?? 1, p.sz ?? 1);
  matrix.compose(position, quaternion, scale);
  mesh.setMatrixAt(index, matrix);
  if (p.colour !== undefined) mesh.setColorAt(index, tint.set(p.colour));
}

interface InstancesProps {
  readonly geometry: BufferGeometry;
  readonly material: Material;
  readonly placements: readonly Placement[];
}

export function Instances({ geometry, material, placements }: InstancesProps): React.JSX.Element {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (mesh === null) return;
    placements.forEach((p, index) => writePlacement(mesh, index, p));
    mesh.count = placements.length;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [placements]);
  return (
    <instancedMesh
      ref={ref}
      args={[geometry, material, Math.max(1, placements.length)]}
      frustumCulled={false}
    />
  );
}
