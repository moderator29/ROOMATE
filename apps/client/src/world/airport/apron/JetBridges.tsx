/**
 * The jet bridges: from each stand's rotunda, two telescoping tunnels on a
 * wheeled drive column out to a cab with glazed sides and a dark canopy that
 * meets the aircraft's front door. Where they reach is `bridgePose.ts`; all
 * the bridges together are a few instanced calls.
 */

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BoxGeometry,
  DynamicDrawUsage,
  Euler,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
  type Material,
} from 'three';
import { STANDS } from '@roomate/content';
import { airfieldPoses } from '../airfieldClock.ts';
import { structureMaterials } from '../buildings/structureMaterials.ts';
import { LINK_FLOOR, bridgePoses } from './bridgePose.ts';

const COUNT = STANDS.filter((s) => s.rotunda !== undefined).length;

type Piece = 'tunnelA' | 'tunnelB' | 'cab' | 'cabGlass' | 'canopy' | 'column' | 'bogie';
const PIECES: readonly { piece: Piece; slot: 'white' | 'cladding' | 'glass' | 'dark' | 'steel' }[] =
  [
    { piece: 'tunnelA', slot: 'cladding' },
    { piece: 'tunnelB', slot: 'white' },
    { piece: 'cab', slot: 'white' },
    { piece: 'cabGlass', slot: 'glass' },
    { piece: 'canopy', slot: 'dark' },
    { piece: 'column', slot: 'steel' },
    { piece: 'bogie', slot: 'dark' },
  ];

export function JetBridges(): React.JSX.Element {
  const meshes = useMemo(() => {
    const materials = structureMaterials();
    const unit = new BoxGeometry(1, 1, 1);
    const out = new Map<Piece, InstancedMesh>();
    for (const { piece, slot } of PIECES) {
      const material = materials.get(slot) as Material;
      const count = piece === 'column' ? COUNT * 2 : COUNT;
      const mesh = new InstancedMesh(unit, material, count);
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.frustumCulled = false;
      /* Beyond what the hall's sun shades. */
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.name = `bridge-${piece}`;
      out.set(piece, mesh);
    }
    return { out, unit };
  }, []);

  useEffect(
    () => () => {
      meshes.unit.dispose();
      for (const mesh of meshes.out.values()) mesh.dispose();
    },
    [meshes],
  );

  const s = useMemo(
    () => ({
      m: new Matrix4(),
      q: new Quaternion(),
      e: new Euler(0, 0, 0, 'YXZ'),
      p: new Vector3(),
      k: new Vector3(),
      back: new Vector3(),
      start: new Vector3(),
      mid: new Vector3(),
      overlap: new Vector3(),
      drive: new Vector3(),
    }),
    [],
  );

  useFrame(() => {
    const put = (
      piece: Piece,
      i: number,
      from: Vector3,
      to: Vector3,
      width: number,
      height: number,
      lift = 0,
    ): void => {
      const mesh = meshes.out.get(piece);
      if (mesh === undefined) return;
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const dz = to.z - from.z;
      const flat = Math.hypot(dx, dz);
      s.e.set(-Math.atan2(dy, flat), Math.atan2(dx, dz), 0);
      s.q.setFromEuler(s.e);
      s.p.set((from.x + to.x) / 2, (from.y + to.y) / 2 + height / 2 + lift, (from.z + to.z) / 2);
      s.k.set(width, height, Math.max(0.01, Math.hypot(flat, dy)));
      mesh.setMatrixAt(i, s.m.compose(s.p, s.q, s.k));
    };
    const box = (
      piece: Piece,
      i: number,
      x: number,
      y: number,
      z: number,
      yaw: number,
      size: readonly [number, number, number],
    ): void => {
      const mesh = meshes.out.get(piece);
      if (mesh === undefined) return;
      s.e.set(0, yaw, 0);
      s.q.setFromEuler(s.e);
      s.p.set(x, y, z);
      s.k.set(size[0], size[1], size[2]);
      mesh.setMatrixAt(i, s.m.compose(s.p, s.q, s.k));
    };

    bridgePoses(airfieldPoses()).forEach((bridge, i) => {
      const r = bridge.rotunda;
      const fx = Math.sin(bridge.cabYaw);
      const fz = Math.cos(bridge.cabYaw);
      /* The tunnel runs from the rotunda's rim to the back of the cab. */
      const back = s.back.set(bridge.cab.x - fx * 1.7, bridge.cab.y, bridge.cab.z - fz * 1.7);
      const dirX = back.x - r.x;
      const dirZ = back.z - r.z;
      const len = Math.hypot(dirX, dirZ) || 1;
      const start = s.start.set(r.x + (dirX / len) * 2.0, LINK_FLOOR, r.z + (dirZ / len) * 2.0);
      const mid = s.mid.copy(start).lerp(back, 0.56);
      const overlap = s.overlap.copy(start).lerp(back, 0.46);
      put('tunnelA', i, start, mid, 2.6, 2.7);
      put('tunnelB', i, overlap, back, 2.9, 2.95, -0.1);
      box(
        'cab',
        i,
        bridge.cab.x,
        bridge.cab.y + 1.55,
        bridge.cab.z,
        bridge.cabYaw,
        [3.6, 3.1, 3.2],
      );
      box(
        'cabGlass',
        i,
        bridge.cab.x,
        bridge.cab.y + 1.9,
        bridge.cab.z,
        bridge.cabYaw,
        [3.66, 1.1, 2.6],
      );
      box(
        'canopy',
        i,
        bridge.cab.x + fx * 1.75,
        bridge.cab.y + 1.5,
        bridge.cab.z + fz * 1.75,
        bridge.cabYaw,
        [3.2, 2.9, 0.5],
      );
      /* The drive column stands under the outer tunnel, two legs to a wheeled bogie. */
      const drive = s.drive.copy(start).lerp(back, 0.74);
      const sideX = Math.cos(Math.atan2(dirX, dirZ));
      const sideZ = -Math.sin(Math.atan2(dirX, dirZ));
      for (const [k, side] of [
        [0, 1],
        [1, -1],
      ] as const) {
        const footY = 0.6;
        const headY = drive.y - 0.1;
        const legs = meshes.out.get('column');
        if (legs !== undefined) {
          s.e.set(0, 0, 0);
          s.q.setFromEuler(s.e);
          s.p.set(drive.x + sideX * side * 0.9, (footY + headY) / 2, drive.z + sideZ * side * 0.9);
          s.k.set(0.3, Math.max(0.1, headY - footY), 0.3);
          legs.setMatrixAt(i * 2 + k, s.m.compose(s.p, s.q, s.k));
        }
      }
      box('bogie', i, drive.x, 0.45, drive.z, Math.atan2(dirX, dirZ), [2.6, 0.9, 1.3]);
    });
    for (const mesh of meshes.out.values()) mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    <group name="airport-jet-bridges">
      {[...meshes.out.values()].map((mesh) => (
        <primitive key={mesh.name} object={mesh} />
      ))}
    </group>
  );
}
