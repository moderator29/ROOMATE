/**
 * The ground vehicles on screen: one draw per kind, however many parts it is
 * made of (`solids.ts`), placed each frame from `groundVehicles`.
 */

import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { DynamicDrawUsage, Euler, InstancedMesh, Matrix4, Quaternion, Vector3 } from 'three';
import { fuseSolids, solidMaterial } from '../../../render/solids.ts';
import { airfieldPoses } from '../airfieldClock.ts';
import { finishOf } from '../buildings/structureMaterials.ts';
import { FieldCopies } from '../fieldCopies.ts';
import { useReleased } from '../../landscape/useReleased.ts';
import { VEHICLE_KINDS, groundVehicles, type VehicleKind } from './groundService.ts';
import { VEHICLE_PAINT, buildVehicle } from './vehicleGeometry.ts';

/** The most of each kind the apron can show at once. */
const CAPACITY: Readonly<Record<VehicleKind, number>> = {
  tug: 48,
  cart: 140,
  'belt-loader': 48,
  'fuel-truck': 24,
  'catering-truck': 24,
  'catering-box': 24,
  scissor: 24,
  'stair-truck': 12,
  stairs: 12,
  pushback: 12,
  'follow-me': 8,
  cone: 120,
};

export function GroundVehicles(): React.JSX.Element {
  const fleets = useMemo(
    () =>
      VEHICLE_KINDS.map((kind) => {
        const geometry = fuseSolids(
          [...buildVehicle(kind)].map(([slot, part]) => [
            part,
            slot === 'paint'
              ? { ...finishOf('paint'), colour: VEHICLE_PAINT[kind] }
              : finishOf(slot),
          ]),
        );
        const mesh = new InstancedMesh(geometry, solidMaterial(), CAPACITY[kind]);
        mesh.name = `apron-${kind}`;
        mesh.instanceMatrix.setUsage(DynamicDrawUsage);
        mesh.receiveShadow = true;
        mesh.count = 0;
        return { kind, mesh, copies: new FieldCopies(mesh, true) };
      }),
    [],
  );

  useReleased(fleets, (gone) => {
    for (const { mesh, copies } of gone) {
      copies.dispose();
      mesh.geometry.dispose();
      mesh.dispose();
    }
  });

  const s = useMemo(
    () => ({
      m: new Matrix4(),
      q: new Quaternion(),
      e: new Euler(),
      p: new Vector3(),
      k: new Vector3(),
      counts: new Map<VehicleKind, number>(),
      byKind: new Map(fleets.map((f) => [f.kind, f.mesh])),
    }),
    [fleets],
  );

  useFrame(({ camera }) => {
    const placed = groundVehicles(airfieldPoses());
    s.counts.clear();
    for (const v of placed) {
      const mesh = s.byKind.get(v.kind);
      const i = s.counts.get(v.kind) ?? 0;
      if (mesh === undefined || i >= CAPACITY[v.kind]) continue;
      s.counts.set(v.kind, i + 1);
      s.e.set(0, v.yaw, 0);
      s.q.setFromEuler(s.e);
      s.p.set(v.x, v.y, v.z);
      /* The stairs stretch along their run as they rise, so their pitch holds. */
      s.k.set(1, v.rise, v.kind === 'stairs' ? v.rise : 1);
      s.m.compose(s.p, s.q, s.k);
      mesh.setMatrixAt(i, s.m);
    }
    for (const { kind, mesh, copies } of fleets) {
      mesh.count = s.counts.get(kind) ?? 0;
      mesh.instanceMatrix.needsUpdate = true;
      copies.look(camera);
    }
  });

  return (
    <group name="airport-ground-vehicles">
      {fleets.flatMap(({ copies }) =>
        copies.objects.map((object) => <primitive key={object.uuid} object={object} />),
      )}
    </group>
  );
}
