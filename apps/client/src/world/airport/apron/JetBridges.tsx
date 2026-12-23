/**
 * The jet bridges: from each stand's rotunda, two telescoping tunnels on a
 * wheeled drive column out to a cab with glazed sides and a dark canopy that
 * meets the aircraft's front door. Where they reach is `bridgePose.ts`; all
 * the bridges together are two calls: the ribbed tunnels, and everything else.
 */

import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BoxGeometry,
  DynamicDrawUsage,
  Euler,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three';
import { STANDS } from '@roomate/content';
import { finishCopies, solidMaterial } from '../../../render/solids.ts';
import { useReleased } from '../../landscape/useReleased.ts';
import { airfieldPoses } from '../airfieldClock.ts';
import type { StructureSlot } from '../buildings/structure.ts';
import { finishOf, structureMaterials } from '../buildings/structureMaterials.ts';
import { FieldCopies } from '../fieldCopies.ts';
import { LINK_FLOOR, bridgePoses } from './bridgePose.ts';

const COUNT = STANDS.filter((s) => s.rotunda !== undefined).length;

type Piece = 'tunnelA' | 'tunnelB' | 'cab' | 'cabGlass' | 'canopy' | 'column' | 'bogie';
/** The plain pieces of one bridge, drawn together: what each is made of, and how many it has. */
const PLAIN: readonly (readonly [Exclude<Piece, 'tunnelA'>, StructureSlot, number])[] = [
  ['tunnelB', 'white', 1],
  ['cab', 'white', 1],
  ['cabGlass', 'glass', 1],
  ['canopy', 'dark', 1],
  ['column', 'steel', 2],
  ['bogie', 'dark', 1],
];

/** Where a plain piece's copies start in the one mesh, `COUNT` bridges of each. */
const FIRST = new Map<Piece, number>();
const COPIES = PLAIN.reduce((sum, [piece, , each]) => {
  FIRST.set(piece, sum);
  return sum + each * COUNT;
}, 0);

export function JetBridges(): React.JSX.Element {
  const built = useMemo(() => {
    const ribbed = new InstancedMesh(
      new BoxGeometry(1, 1, 1),
      structureMaterials().get('cladding'),
      COUNT,
    );
    ribbed.name = 'bridge-tunnel';
    const box = new BoxGeometry(1, 1, 1);
    finishCopies(
      box,
      PLAIN.flatMap(([, slot, each]) => Array.from({ length: each * COUNT }, () => finishOf(slot))),
    );
    const plain = new InstancedMesh(box, solidMaterial(), COPIES);
    plain.name = 'bridge-plain';
    return [ribbed, plain].map((mesh) => {
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      mesh.receiveShadow = true;
      return { mesh, copies: new FieldCopies(mesh, true) };
    });
  }, []);

  useReleased(built, (gone) => {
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

  useFrame(({ camera }) => {
    const set = (piece: Piece, i: number): void => {
      const first = FIRST.get(piece);
      built[first === undefined ? 0 : 1]?.mesh.setMatrixAt((first ?? 0) + i, s.m);
    };
    const put = (
      piece: Piece,
      i: number,
      from: Vector3,
      to: Vector3,
      width: number,
      height: number,
      lift = 0,
    ): void => {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const dz = to.z - from.z;
      const flat = Math.hypot(dx, dz);
      s.e.set(-Math.atan2(dy, flat), Math.atan2(dx, dz), 0);
      s.q.setFromEuler(s.e);
      s.p.set((from.x + to.x) / 2, (from.y + to.y) / 2 + height / 2 + lift, (from.z + to.z) / 2);
      s.k.set(width, height, Math.max(0.01, Math.hypot(flat, dy)));
      s.m.compose(s.p, s.q, s.k);
      set(piece, i);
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
      s.e.set(0, yaw, 0);
      s.q.setFromEuler(s.e);
      s.p.set(x, y, z);
      s.k.set(size[0], size[1], size[2]);
      s.m.compose(s.p, s.q, s.k);
      set(piece, i);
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
        s.p.set(drive.x + sideX * side * 0.9, (footY + headY) / 2, drive.z + sideZ * side * 0.9);
        s.k.set(0.3, Math.max(0.1, headY - footY), 0.3);
        s.m.compose(s.p, s.q.identity(), s.k);
        set('column', i * 2 + k);
      }
      box('bogie', i, drive.x, 0.45, drive.z, Math.atan2(dirX, dirZ), [2.6, 0.9, 1.3]);
    });
    for (const { mesh, copies } of built) {
      mesh.instanceMatrix.needsUpdate = true;
      copies.look(camera);
    }
  });

  return (
    <group name="airport-jet-bridges">
      {built.flatMap(({ copies }) =>
        copies.objects.map((object) => <primitive key={object.uuid} object={object} />),
      )}
    </group>
  );
}
