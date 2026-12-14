/**
 * Every piece of kit in the hall, drawn as one mesh per finish.
 *
 * The anchors say where each thing stands (`SPORTS_CENTRE_STAND_IN` until
 * Lane 27's place lands); `EQUIPMENT` says what each kind is made of. Parts
 * are placed in hall space and merged by finish once, so three treadmills,
 * three bikes and the rest cost ten draw calls between them, not three
 * hundred.
 */

import { useMemo } from 'react';
import {
  BoxGeometry,
  CylinderGeometry,
  Euler,
  Matrix4,
  Quaternion,
  Vector3,
  type BufferGeometry,
} from 'three';
import { anchorKind, type StandInAnchor } from '@roomate/content';
import { fuseGeometry } from '../../scene/mergeParts.ts';
import { EQUIPMENT, HALL_DRESSING, type Finish, type Part } from './equipmentParts.ts';
import { finishMaterial } from './materials.ts';

const DEG = Math.PI / 180;

function partGeometry(part: Part): BufferGeometry {
  if (part.shape === 'box') return new BoxGeometry(...part.size);
  const [r, h, r2] = part.size;
  return new CylinderGeometry(r, r2, h, 14);
}

/** One part, placed in hall space by its anchor's position and facing. */
function placed(part: Part, x: number, y: number, z: number, facing: number): BufferGeometry {
  const geometry = partGeometry(part);
  const local = new Matrix4().compose(
    new Vector3(...part.at),
    new Quaternion().setFromEuler(new Euler(...(part.rot ?? [0, 0, 0]))),
    new Vector3(1, 1, 1),
  );
  const world = new Matrix4().compose(
    new Vector3(x, y, z),
    new Quaternion().setFromEuler(new Euler(0, facing, 0)),
    new Vector3(1, 1, 1),
  );
  geometry.applyMatrix4(world.multiply(local));
  return geometry;
}

/** The hall's kit, merged by finish. */
export function buildEquipment(anchors: readonly StandInAnchor[]): Map<Finish, BufferGeometry> {
  const byFinish = new Map<Finish, BufferGeometry[]>();
  const add = (part: Part, x: number, y: number, z: number, facing: number): void => {
    const list = byFinish.get(part.finish) ?? [];
    list.push(placed(part, x, y, z, facing));
    byFinish.set(part.finish, list);
  };
  for (const anchor of anchors) {
    const parts = EQUIPMENT[anchorKind(anchor.id)];
    if (parts === undefined) continue;
    for (const part of parts) add(part, anchor.use.x, 0, anchor.use.z, anchor.use.facing * DEG);
  }
  for (const item of HALL_DRESSING) {
    for (const part of item.parts) add(part, item.x, 0, item.z, item.facing);
  }
  const merged = new Map<Finish, BufferGeometry>();
  for (const [finish, parts] of byFinish) merged.set(finish, fuseGeometry(parts));
  return merged;
}

export function EquipmentSet({
  anchors,
}: {
  readonly anchors: readonly StandInAnchor[];
}): React.JSX.Element {
  const merged = useMemo(() => [...buildEquipment(anchors)], [anchors]);
  return (
    <group>
      {merged.map(([finish, geometry]) => (
        <mesh
          key={finish}
          geometry={geometry}
          material={finishMaterial(finish)}
          castShadow
          receiveShadow
        />
      ))}
    </group>
  );
}
