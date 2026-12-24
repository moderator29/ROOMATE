/**
 * The ground vehicles on screen: one instanced mesh per kind, and one
 * more for a kind with a laid surface on it, placed
 * each frame from `groundVehicles`, the body tinted per kind.
 */

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  Color,
  DynamicDrawUsage,
  Euler,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type Material,
} from 'three';
import { InTheLens } from '../inTheLens.ts';
import { airfieldPoses } from '../airfieldClock.ts';
import { inOneFinish, isPlain, type PlainSlot } from '../buildings/oneFinish.ts';
import { plainMaterial, structureMaterials } from '../buildings/structureMaterials.ts';
import { VEHICLE_KINDS, groundVehicles, type VehicleKind } from './groundService.ts';
import { VEHICLE_PAINT, buildVehicle } from './vehicleGeometry.ts';
import { drawFront } from '../../../render/sendUsed.ts';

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

/** From the middle of the longest of them to its furthest corner, metres. */
const REACH_M = 8;

export function GroundVehicles(): React.JSX.Element {
  const fleets = useMemo(() => {
    return VEHICLE_KINDS.map((kind) => {
      const tint = new Color(VEHICLE_PAINT[kind]);
      const plain: [PlainSlot, BufferGeometry][] = [];
      const looks: [BufferGeometry, Material][] = [];
      for (const [slot, geometry] of buildVehicle(kind)) {
        const material = isPlain(slot) ? undefined : structureMaterials().get(slot);
        if (isPlain(slot)) plain.push([slot, geometry]);
        else if (material !== undefined) looks.push([geometry, material]);
      }
      const whole = inOneFinish(plain);
      if (whole !== null) looks.unshift([whole, plainMaterial()]);
      const meshes = looks.map(([geometry, material], at) => {
        const mesh = new InstancedMesh(geometry, material, CAPACITY[kind]);
        mesh.name = `apron-${kind}-${String(at)}`;
        mesh.instanceMatrix.setUsage(DynamicDrawUsage);
        mesh.frustumCulled = false;
        /* The hall's sun shades the hall: out here a shadow was drawn and never seen. */
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        mesh.count = 0;
        if (material === plainMaterial())
          for (let i = 0; i < CAPACITY[kind]; i += 1) mesh.setColorAt(i, tint);
        return mesh;
      });
      return { kind, meshes };
    });
  }, []);

  useEffect(
    () => () => {
      for (const { meshes } of fleets)
        for (const mesh of meshes) {
          mesh.geometry.dispose();
          mesh.dispose();
        }
    },
    [fleets],
  );

  const s = useMemo(
    () => ({
      m: new Matrix4(),
      q: new Quaternion(),
      e: new Euler(),
      p: new Vector3(),
      k: new Vector3(),
      counts: new Map<VehicleKind, number>(),
      byKind: new Map(fleets.map((f) => [f.kind, f.meshes])),
    }),
    [fleets],
  );

  const lens = useMemo(() => new InTheLens(), []);

  useFrame(({ camera }) => {
    lens.look(camera);
    const placed = groundVehicles(airfieldPoses());
    s.counts.clear();
    for (const v of placed) {
      if (!lens.sees(v.x, v.y + 1.5, v.z, REACH_M)) continue;
      const meshes = s.byKind.get(v.kind);
      const i = s.counts.get(v.kind) ?? 0;
      if (meshes === undefined || i >= CAPACITY[v.kind]) continue;
      s.counts.set(v.kind, i + 1);
      s.e.set(0, v.yaw, 0);
      s.q.setFromEuler(s.e);
      s.p.set(v.x, v.y, v.z);
      /* The stairs stretch along their run as they rise, so their pitch holds. */
      s.k.set(1, v.rise, v.kind === 'stairs' ? v.rise : 1);
      s.m.compose(s.p, s.q, s.k);
      for (const mesh of meshes) mesh.setMatrixAt(i, s.m);
    }
    for (const { kind, meshes } of fleets)
      for (const mesh of meshes) drawFront(mesh, s.counts.get(kind) ?? 0);
  });

  return (
    <group name="airport-ground-vehicles">
      {fleets.flatMap(({ meshes }) =>
        meshes.map((mesh) => <primitive key={mesh.name} object={mesh} />),
      )}
    </group>
  );
}
