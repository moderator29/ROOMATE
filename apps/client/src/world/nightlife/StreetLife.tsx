/**
 * The quarter's people and vehicles.
 *
 * People are the crowd's own models (`world/life/Crowd.tsx`), stood on the
 * pavement from `streetCast.ts`: queues, door hosts, diners, drinkers,
 * groups walking. Vehicles are the fleet's (`world/transit`): cars parked
 * along both kerbs, taxis at the rank with their roof lights on, and a few
 * cars moving down the Parade with their lamps lit. Lane 12's traffic and
 * Lane 17's night routines replace the hand-placed parts when they land.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, MeshBasicMaterial, BoxGeometry, type InstancedMesh } from 'three';
import type { CrowdPerson } from '@roomate/sim';
import { Crowd } from '../life/Crowd.tsx';
import { VehicleFleetMesh, useFleetHandle } from '../vehicle/VehicleFleet.tsx';
import type { DrawnVehicle, VehicleLamps } from '../vehicle/drawn.ts';
import { writePlacement } from './Instances.tsx';
import { KERB_TOP, parkedBays, taxiBays, unitHash } from './layout.ts';
import { quarterLooks, quarterStanders, quarterWalkers, walkerAt } from './streetCast.ts';

const PARKED_COLOURS = [
  '#1b1d22',
  '#d9d6cf',
  '#5c6670',
  '#2d3a4a',
  '#7d1f22',
  '#3c3f44',
  '#b8b2a6',
];
/** A parked car waiting with its hazards on: no headlamps, only the blink. */
const HAZARDS: VehicleLamps = { head: 0, tail: 0, indicator: 'hazard', reverse: false };

const PARKED_KINDS = ['sedan', 'hatchback', 'suv', 'compact', 'family', 'large-suv'] as const;
const TAXI_COLOUR = '#f2f0ea';

/** Cars moving along the Parade: lane, direction, speed, a start offset. */
const MOVING = [
  { z: 1.7, dir: 1, speed: 9, offset: 0, kindId: 'sedan', colour: '#202328' },
  { z: 1.7, dir: 1, speed: 9, offset: 70, kindId: 'suv', colour: '#c8c4bb' },
  { z: -1.7, dir: -1, speed: 8, offset: 30, kindId: 'hatchback', colour: '#3a4a5c' },
  { z: -1.7, dir: -1, speed: 8, offset: 105, kindId: 'sedan', colour: TAXI_COLOUR },
] as const;
const ROAD_SPAN = 180;

interface LifeProps {
  readonly night: boolean;
  readonly viewer: { readonly x: number; readonly z: number };
}

export function StreetLife({ night, viewer }: LifeProps): React.JSX.Element {
  const standers = useMemo(() => quarterStanders(night, quarterLooks(60)), [night]);
  const walkers = useMemo(() => quarterWalkers(night), [night]);
  const looks = useMemo(() => quarterLooks(60), []);
  const peopleRef = useRef<readonly CrowdPerson[]>(standers);
  const viewerRef = useRef(viewer);
  viewerRef.current = viewer;
  const rolesRef = useRef<ReadonlyMap<string, string>>(new Map());

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    const moving = walkers.map((walker, i) => {
      const look = looks[(i + standers.length) % looks.length] ?? looks[0];
      return look === undefined ? null : walkerAt(walker, standers.length + i, look, t);
    });
    peopleRef.current = [...standers, ...moving.filter((p): p is CrowdPerson => p !== null)];
  });

  const parked = useMemo<DrawnVehicle[]>(() => {
    const bays = parkedBays().map((bay, i) => ({
      ...bay,
      kindId: PARKED_KINDS[Math.floor(unitHash(i + 3) * PARKED_KINDS.length)] ?? 'sedan',
      colour: PARKED_COLOURS[Math.floor(unitHash(i + 11) * PARKED_COLOURS.length)] ?? '#222',
      /* One car in six waits with its hazards on and somebody at the wheel. */
      ...(i % 6 === 2 ? { lamps: HAZARDS } : {}),
    }));
    const taxis = taxiBays().map((bay) => ({
      ...bay,
      kindId: 'sedan' as const,
      colour: TAXI_COLOUR,
    }));
    /* By day a delivery van stands in Late Lane, unloading at the clubs' back doors. */
    const van: DrawnVehicle[] = night
      ? []
      : [{ x: 9.6, z: -27, facing: Math.PI, kindId: 'delivery', colour: '#e8e6e0' }];
    return [...bays, ...taxis, ...van];
  }, [night]);
  const capacity = parked.length + MOVING.length + 1;
  const fleet = useFleetHandle();
  const lights = useRef<InstancedMesh>(null);
  const lightGeometry = useMemo(() => new BoxGeometry(0.22, 0.12, 0.05), []);
  const lightMaterial = useMemo(() => new MeshBasicMaterial({ toneMapped: false }), []);
  const roof = useMemo(() => new Color('#ffd27a').multiplyScalar(night ? 2.4 : 0.8), [night]);
  const taxiCount = taxiBays().length;
  const lightCount = taxiCount;
  /* The fleet lights its own lamps: dipped heads and tails by night, off by day. */
  const lamps = useMemo<VehicleLamps>(
    () => ({ head: night ? 1 : 0, tail: night ? 1 : 0, indicator: 'none', reverse: false }),
    [night],
  );

  useFrame(({ clock, camera }) => {
    const t = clock.getElapsedTime();
    const moving: DrawnVehicle[] = MOVING.map((car) => {
      const travelled = (car.offset + t * car.speed) % ROAD_SPAN;
      const x = car.dir > 0 ? -90 + travelled : 90 - travelled;
      return {
        x,
        z: car.z,
        facing: car.dir > 0 ? Math.PI / 2 : -Math.PI / 2,
        kindId: car.kindId,
        colour: car.colour,
        spin: (t * car.speed) / 0.31,
        lamps,
      };
    });
    fleet.current?.write([...parked, ...moving], 0, capacity, camera.position, t);

    const mesh = lights.current;
    if (mesh === null) return;
    let slot = 0;
    for (const taxi of taxiBays()) {
      writePlacement(mesh, slot, {
        x: taxi.x,
        y: 1.55,
        z: taxi.z,
        ry: taxi.facing,
        sx: 3,
        sy: 1.6,
        sz: 4,
      });
      mesh.setColorAt(slot, roof);
      slot += 1;
    }
    mesh.count = slot;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor !== null) mesh.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      <group position={[0, KERB_TOP, 0]}>
        <Crowd
          peopleRef={peopleRef}
          capacity={standers.length + walkers.length}
          viewerRef={viewerRef}
          rolesRef={rolesRef}
        />
      </group>
      <VehicleFleetMesh capacity={capacity} handle={fleet} sky={night ? 'night' : 'day'} />
      <instancedMesh
        ref={lights}
        args={[lightGeometry, lightMaterial, lightCount]}
        frustumCulled={false}
      />
    </group>
  );
}
