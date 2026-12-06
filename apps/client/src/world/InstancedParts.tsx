/**
 * One `InstancedMesh` per kit part, which is one draw call per part.
 *
 * This is the whole performance argument of the district made concrete: a
 * street of a hundred buildings is about twenty draw calls, and adding
 * buildings costs matrix entries rather than draw calls. The matrices are
 * written once when the instance list changes — never per frame — because
 * the streaming plan only changes when a block changes level of detail.
 */

import { useLayoutEffect, useMemo, useRef } from 'react';
import {
  BoxGeometry,
  Color,
  Euler,
  IcosahedronGeometry,
  type InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three';
import type { KitInstance, KitPart } from '@roomate/world';
import { materialFor } from './districtMaterials.ts';

/** One unit box, shared by every square part in the district. */
const UNIT_BOX = new BoxGeometry(1, 1, 1);
/** A twenty-faced blob: a tree crown and a planter's planting. */
const BLOB = new IcosahedronGeometry(0.5, 0);

function geometryFor(part: KitPart): BoxGeometry | IcosahedronGeometry {
  return part === 'crown' ? BLOB : UNIT_BOX;
}

interface InstancedPartsProps {
  readonly part: KitPart;
  readonly instances: readonly KitInstance[];
}

export function InstancedParts({ part, instances }: InstancedPartsProps): React.JSX.Element | null {
  const ref = useRef<InstancedMesh>(null);
  const geometry = useMemo(() => geometryFor(part), [part]);
  const material = useMemo(() => materialFor(part), [part]);

  useLayoutEffect(() => {
    const mesh = ref.current;
    if (mesh === null) return;
    const matrix = new Matrix4();
    const position = new Vector3();
    const scale = new Vector3();
    const rotation = new Quaternion();
    // Y first, then the tilt about the box's own X: an awning leans over the
    // pavement rather than swinging round the building.
    const euler = new Euler(0, 0, 0, 'YXZ');
    const colour = new Color();

    instances.forEach((instance, index) => {
      euler.set(instance.tiltX, instance.rotationY, 0);
      rotation.setFromEuler(euler);
      position.set(instance.x, instance.y, instance.z);
      scale.set(instance.sx, instance.sy, instance.sz);
      matrix.compose(position, rotation, scale);
      mesh.setMatrixAt(index, matrix);
      mesh.setColorAt(index, colour.set(instance.colour));
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [instances]);

  if (instances.length === 0) return null;

  return (
    <instancedMesh
      ref={ref}
      // The count is fixed at construction, so a changed count is a new mesh.
      key={`${part}-${instances.length}`}
      args={[geometry, material, instances.length]}
      frustumCulled
    />
  );
}
