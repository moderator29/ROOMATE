/**
 * The landside's moving and parked vehicles on screen: one instanced mesh
 * per kind and material, placed each frame from `landsideTraffic`, each
 * body tinted from its kind's paints.
 */

import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  CylinderGeometry,
  Color,
  DynamicDrawUsage,
  Euler,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three';
import { RAIL_REAL_SECONDS_PER_SIM_MINUTE } from '@roomate/content';
import { airfieldMinute } from '../airfieldClock.ts';
import { Structure } from '../buildings/structure.ts';
import { structureMaterials } from '../buildings/structureMaterials.ts';
import { MONORAIL, TRAIN, landsideTraffic, type TrafficKind } from './landsideTraffic.ts';

const KINDS: readonly TrafficKind[] = ['car', 'taxi', 'bus', 'monorail', 'train'];

const CAPACITY: Readonly<Record<TrafficKind, number>> = {
  car: 900,
  taxi: 40,
  bus: 20,
  monorail: MONORAIL.cars,
  train: TRAIN.cars,
};

/** Each kind's paints: muted city car colours, the taxis and buses in their fleet colours. */
const PAINTS: Readonly<Record<TrafficKind, readonly string[]>> = {
  car: ['#e6e4de', '#2a2d31', '#8d939a', '#4a5868', '#7b2f2c', '#d2cbbb', '#2f4a3c', '#b9bcbf'],
  taxi: ['#e8b92f'],
  bus: ['#e9e6df', '#2f6f73'],
  monorail: ['#eef0f1'],
  train: ['#e9eaea'],
};

function wheel(s: Structure, x: number, y: number, z: number, r: number): void {
  const tyre = new CylinderGeometry(r, r, 0.24, 12);
  tyre.rotateZ(Math.PI / 2);
  tyre.translate(x, y, z);
  s.add('dark', tyre);
}

function carBody(s: Structure, length: number, width: number): void {
  s.box('paint', [0, 0.55, 0], [width, 0.6, length]);
  s.box('paint', [0, 1.05, -0.2], [width - 0.12, 0.45, length * 0.52]);
  s.box('glass', [0, 1.06, -0.2], [width - 0.08, 0.36, length * 0.5]);
  s.box('dark', [0, 0.32, 0], [width - 0.1, 0.16, length - 0.1]);
  s.box('lit', [width / 2 - 0.25, 0.62, length / 2 + 0.01], [0.3, 0.12, 0.02]);
  s.box('lit', [-width / 2 + 0.25, 0.62, length / 2 + 0.01], [0.3, 0.12, 0.02]);
  for (const x of [-width / 2 + 0.1, width / 2 - 0.1]) {
    wheel(s, x, 0.33, length * 0.32, 0.33);
    wheel(s, x, 0.33, -length * 0.32, 0.33);
  }
}

function railCar(
  s: Structure,
  length: number,
  width: number,
  height: number,
  stripe: 'hivis' | 'dark',
): void {
  s.box('paint', [0, height / 2 + 0.4, 0], [width, height, length - 0.6]);
  s.box('glass', [0, height * 0.62 + 0.4, 0], [width + 0.02, height * 0.32, length - 2.4]);
  s.box(stripe, [0, height * 0.3 + 0.4, 0], [width + 0.03, 0.22, length - 0.8]);
  s.box('dark', [0, 0.25, 0], [width - 0.4, 0.5, length - 2]);
  s.box('roof', [0, height + 0.45, 0], [width - 0.5, 0.2, length - 2]);
}

const BUILD: Readonly<Record<TrafficKind, (s: Structure) => void>> = {
  car: (s) => carBody(s, 4.4, 1.82),
  taxi: (s) => {
    carBody(s, 4.6, 1.84);
    s.box('lit', [0, 1.38, -0.2], [0.7, 0.16, 0.28]);
    s.box('dark', [0, 0.62, 0], [1.86, 0.08, 2.2]);
  },
  bus: (s) => {
    s.box('paint', [0, 1.75, 0], [2.5, 2.7, 12]);
    s.box('glass', [0, 2.2, -0.3], [2.52, 1.1, 10.6]);
    s.box('glass', [0, 1.9, 5.98], [2.3, 1.6, 0.06]);
    s.box('dark', [0, 0.45, 0], [2.4, 0.3, 11.8]);
    s.box('roof', [0, 3.15, 0], [2.3, 0.2, 9]);
    s.box('lit', [0, 3.0, 6.01], [1.4, 0.24, 0.02]);
    for (const x of [-1.18, 1.18]) {
      wheel(s, x, 0.5, 4, 0.5);
      wheel(s, x, 0.5, -3.6, 0.5);
    }
  },
  monorail: (s) => {
    railCar(s, MONORAIL.carLength, 2.8, 2.6, 'dark');
    /* A rounded nose at each end. */
    for (const end of [-1, 1]) {
      const nose = new CylinderGeometry(1.4, 1.4, 2.8, 16, 1, false, 0, Math.PI);
      nose.rotateZ(Math.PI / 2);
      nose.rotateY(end > 0 ? 0 : Math.PI);
      nose.scale(1, 0.95, 0.5);
      nose.translate(0, 1.7, end * (MONORAIL.carLength / 2 - 0.3));
      s.add('paint', nose);
    }
    s.box('dark', [0, -0.2, 0], [1.1, 0.7, MONORAIL.carLength - 1]);
  },
  train: (s) => {
    railCar(s, TRAIN.carLength, 2.9, 3.0, 'hivis');
    for (const z of [-TRAIN.carLength / 2 + 3, TRAIN.carLength / 2 - 3]) {
      s.box('dark', [0, 0.1, z], [2.2, 0.5, 2.4]);
    }
    s.box('dark', [0, 4.1, 0], [0.4, 0.4, 2]);
  },
};

export function LandsideTraffic(): React.JSX.Element {
  const fleets = useMemo(() => {
    const materials = structureMaterials();
    return KINDS.map((kind) => {
      const s = new Structure();
      BUILD[kind](s);
      const meshes: InstancedMesh[] = [];
      for (const [slot, geometry] of s.build()) {
        const material = materials.get(slot);
        if (material === undefined) continue;
        const mesh = new InstancedMesh(geometry, material, CAPACITY[kind]);
        mesh.name = `landside-${kind}-${slot}`;
        mesh.instanceMatrix.setUsage(DynamicDrawUsage);
        mesh.frustumCulled = false;
        mesh.castShadow = slot !== 'glass' && slot !== 'lit' && kind !== 'car';
        mesh.receiveShadow = true;
        mesh.count = 0;
        if (slot === 'paint') {
          const first = new Color(PAINTS[kind][0] ?? '#ffffff');
          for (let i = 0; i < CAPACITY[kind]; i += 1) mesh.setColorAt(i, first);
        }
        meshes.push(mesh);
      }
      return { kind, meshes, paints: PAINTS[kind].map((c) => new Color(c)) };
    });
  }, []);

  useEffect(
    () => () => {
      for (const { meshes } of fleets) {
        for (const mesh of meshes) {
          mesh.geometry.dispose();
          mesh.dispose();
        }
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
      one: new Vector3(1, 1, 1),
      counts: new Map<TrafficKind, number>(),
      byKind: new Map(fleets.map((f) => [f.kind, f])),
    }),
    [fleets],
  );

  useFrame(() => {
    const seconds = airfieldMinute() * RAIL_REAL_SECONDS_PER_SIM_MINUTE;
    s.counts.clear();
    for (const v of landsideTraffic(seconds)) {
      const fleet = s.byKind.get(v.kind);
      const i = s.counts.get(v.kind) ?? 0;
      if (fleet === undefined || i >= CAPACITY[v.kind]) continue;
      s.counts.set(v.kind, i + 1);
      s.e.set(0, v.yaw, 0);
      s.q.setFromEuler(s.e);
      s.p.set(v.x, v.y, v.z);
      s.m.compose(s.p, s.q, s.one);
      const paint = fleet.paints[v.paint % fleet.paints.length];
      for (const mesh of fleet.meshes) {
        mesh.setMatrixAt(i, s.m);
        if (paint !== undefined && mesh.name.endsWith('-paint')) mesh.setColorAt(i, paint);
      }
    }
    for (const { kind, meshes } of fleets) {
      const n = s.counts.get(kind) ?? 0;
      for (const mesh of meshes) {
        mesh.count = n;
        mesh.instanceMatrix.needsUpdate = true;
        if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
      }
    }
  });

  return (
    <group name="airport-landside-traffic">
      {fleets.flatMap(({ meshes }) =>
        meshes.map((mesh) => <primitive key={mesh.name} object={mesh} />),
      )}
    </group>
  );
}
