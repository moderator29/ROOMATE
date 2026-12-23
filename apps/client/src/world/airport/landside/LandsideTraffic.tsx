/**
 * The landside's moving and parked vehicles on screen, placed each frame
 * from `landsideTraffic`. Near the terminal, the road's cars, taxis and
 * buses are the city's own fleet (`world/vehicle/`): modelled bodies,
 * plates, badges, lamps and raccoons at the wheel. Further out, and in the
 * car parks, they are the far tier: one draw per kind, only of those in the
 * picture, each body tinted from its kind's paints. The far tier throws no
 * shadow: the sun's map ends at the hall, thirty metres short of the road.
 */

import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  CircleGeometry,
  CylinderGeometry,
  Color,
  DynamicDrawUsage,
  Euler,
  InstancedMesh,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three';
import {
  RAIL_REAL_SECONDS_PER_SIM_MINUTE,
  VEHICLE_LOOK,
  type VehicleKindId,
} from '@roomate/content';
import { InViewInstances } from '../../../render/inViewInstances.ts';
import { fuseSolids, solidMaterial } from '../../../render/solids.ts';
import { useReleased } from '../../landscape/useReleased.ts';
import type { DrawnVehicle } from '../../vehicle/drawn.ts';
import { VehicleFleetMesh, useFleetHandle } from '../../vehicle/VehicleFleet.tsx';
import { airfieldMinute } from '../airfieldClock.ts';
import { Structure } from '../buildings/structure.ts';
import { finishOf } from '../buildings/structureMaterials.ts';
import { LANDSIDE } from '../buildings/landsidePlan.ts';
import { LANES, MONORAIL, TRAIN, landsideTraffic, type TrafficKind } from './landsideTraffic.ts';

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

/** Along the road, the stretch in front of the terminal drawn with the near fleet. */
const NEAR_X = [-130, 180] as const;
/** The road's far edge: anything south of it is in a car park. */
const ROAD_END_Z = LANDSIDE.throughRoad[1] + 1;
/** How many vehicles the road carries, so the near fleet has a slot for each. */
const ROAD_VEHICLES = LANES.reduce((sum, lane) => sum + lane.vehicles, 0);
/** The near fleet's kinds for a far-tier kind: cars vary by a hash of the vehicle. */
const NEAR_CARS: readonly VehicleKindId[] = ['compact', 'hatchback', 'sedan', 'family', 'suv'];
const WHEEL_R = 0.33;
const WHEEL_SIDES = 8;

function nearKind(kind: TrafficKind, id: number): VehicleKindId | null {
  if (kind === 'taxi') return 'flagcar';
  if (kind === 'bus') return 'city-bus';
  if (kind === 'car') return NEAR_CARS[id % NEAR_CARS.length] ?? 'sedan';
  return null;
}

/** Seen from across the road: round enough, and nothing on the side that faces the body. */
function wheel(s: Structure, x: number, y: number, z: number, r: number): void {
  const tyre = new CylinderGeometry(r, r, 0.24, WHEEL_SIDES, 1, true);
  tyre.rotateZ(Math.PI / 2);
  tyre.translate(x, y, z);
  s.add('dark', tyre);
  const face = new CircleGeometry(r, WHEEL_SIDES);
  face.rotateY((Math.sign(x) * Math.PI) / 2);
  face.translate(x + Math.sign(x) * 0.12, y, z);
  s.add('dark', face);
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

export function LandsideTraffic({ hour }: { readonly hour: number }): React.JSX.Element {
  const near = useFleetHandle();
  const night = hour < 7 || hour >= 17.5;
  const fleets = useMemo(
    () =>
      KINDS.map((kind) => {
        const s = new Structure();
        BUILD[kind](s);
        const geometry = fuseSolids(
          [...s.build()].map(([slot, part]) => [
            part,
            { ...finishOf(slot), tinted: slot === 'paint' },
          ]),
        );
        const mesh = new InstancedMesh(geometry, solidMaterial(), CAPACITY[kind]);
        mesh.name = `landside-${kind}`;
        mesh.instanceMatrix.setUsage(DynamicDrawUsage);
        mesh.receiveShadow = true;
        mesh.count = 0;
        const paints = PAINTS[kind].map((c) => new Color(c));
        const first = paints[0] ?? new Color();
        for (let i = 0; i < CAPACITY[kind]; i += 1) mesh.setColorAt(i, first);
        return { kind, mesh, paints, view: new InViewInstances(mesh) };
      }),
    [],
  );

  useReleased(fleets, (gone) => {
    for (const { mesh, view } of gone) {
      view.dispose();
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
      one: new Vector3(1, 1, 1),
      counts: new Map<TrafficKind, number>(),
      byKind: new Map(fleets.map((f) => [f.kind, f])),
    }),
    [fleets],
  );

  const drawn = useMemo<DrawnVehicle[]>(() => [], []);

  useFrame(({ camera }) => {
    const seconds = airfieldMinute() * RAIL_REAL_SECONDS_PER_SIM_MINUTE;
    s.counts.clear();
    drawn.length = 0;
    const head = night ? VEHICLE_LOOK.levels.headNight : VEHICLE_LOOK.levels.headDay;
    const tail = night ? VEHICLE_LOOK.levels.tailNight : VEHICLE_LOOK.levels.tailDay;
    let index = 0;
    for (const v of landsideTraffic(seconds)) {
      const road = index < ROAD_VEHICLES && v.z < ROAD_END_Z;
      const roadId = index;
      index += 1;
      const kindId = road && v.x > NEAR_X[0] && v.x < NEAR_X[1] ? nearKind(v.kind, roadId) : null;
      if (kindId !== null) {
        drawn.push({
          x: v.x,
          z: v.z,
          facing: v.yaw,
          kindId,
          colour: PAINTS[v.kind][v.paint % PAINTS[v.kind].length] ?? '#ffffff',
          spin: (v.x * Math.sign(Math.sin(v.yaw))) / WHEEL_R,
          lamps: { head, tail, indicator: 'none', reverse: false },
          /* A stable id per road vehicle, so its riders stay the same raccoons. */
          sound: { id: roadId + 1, speedMps: 0 },
        });
        continue;
      }
      const fleet = s.byKind.get(v.kind);
      const i = s.counts.get(v.kind) ?? 0;
      if (fleet === undefined || i >= CAPACITY[v.kind]) continue;
      s.counts.set(v.kind, i + 1);
      s.e.set(0, v.yaw, 0);
      s.q.setFromEuler(s.e);
      s.p.set(v.x, v.y, v.z);
      s.m.compose(s.p, s.q, s.one);
      const paint = fleet.paints[v.paint % fleet.paints.length];
      fleet.mesh.setMatrixAt(i, s.m);
      if (paint !== undefined) fleet.mesh.setColorAt(i, paint);
    }
    near.current?.write(drawn, 0, ROAD_VEHICLES);
    for (const { kind, mesh, view } of fleets) {
      mesh.count = s.counts.get(kind) ?? 0;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
      view.look(camera);
    }
  });

  return (
    <group name="airport-landside-traffic">
      {fleets.map(({ view }) => (
        <primitive key={view.mesh.name} object={view.mesh} />
      ))}
      <VehicleFleetMesh capacity={ROAD_VEHICLES} handle={near} sky={night ? 'night' : 'day'} />
    </group>
  );
}
