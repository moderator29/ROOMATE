/**
 * The cars in a street's lift shafts: the moving half of the shared vertical kit.
 *
 * The kit (`packages/world/src/building/vertical.ts`) draws what is fixed and
 * records every shaft. This draws a car in each, with its two door leaves and
 * a pair of landing doors at every stop, and runs each car on the one lift
 * machine, `liftStep` from @roomate/sim. A chime sounds as a car comes level
 * and the doors slide with their own sound, when the viewer is near enough to
 * hear them.
 *
 * Nobody riding, a car is not left standing: it answers a seeded round of
 * calls, so a lobby's lift bank is a working bank of lifts. Gameplay calls a
 * car through `callLift` and `pressInLift`, keyed by the shaft's id.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  BoxGeometry,
  type Group,
  type InstancedMesh,
  type Mesh,
  MeshStandardMaterial,
  Object3D,
} from 'three';
import { BUILDING_SOUND, LIFT } from '@roomate/content';
import type { LiftShaft } from '@roomate/world';
import {
  createRng,
  liftCarCall,
  liftHallCall,
  liftInit,
  liftStep,
  nextRandom,
  seedFromString,
  type LiftSpec,
  type LiftState,
  type RngState,
} from '@roomate/sim';
import { playAt } from '../../../audio/engine/engine.ts';
import { libraryParameters } from '../../../scene/materials/sharedMaterial.ts';

interface Car {
  readonly shaft: LiftShaft;
  readonly spec: LiftSpec;
  state: LiftState;
  /** Seconds the car has stood idle with its doors shut. */
  idle: number;
  rng: RngState;
}

/** Where the viewer stands on the ground: the same ref the building set plans its tiers by. */
type ViewerRef = { readonly current: { readonly x: number; readonly z: number } | null };

/** Live cars by shaft id, for gameplay to call. Filled while a set is mounted. */
const CARS = new Map<string, Car>();

/** A landing button: call shaft `id` to `stop` (index into its stops), going `direction`. */
export function callLift(id: string, stop: number, direction: -1 | 1): void {
  const car = CARS.get(id);
  if (car !== undefined) car.state = liftHallCall(car.spec, car.state, stop, direction);
}

/** A button inside the car. */
export function pressInLift(id: string, stop: number): void {
  const car = CARS.get(id);
  if (car !== undefined) car.state = liftCarCall(car.spec, car.state, stop);
}

/** Where a car is: its floor height, door openness and the stop it stands at or passed. */
export function liftNow(id: string): LiftState | null {
  return CARS.get(id)?.state ?? null;
}

/** How long a car waits idle before it answers the next pretend caller, s. */
const IDLE_CALL = 6;
/** Beyond this, metres, a lift is not heard. */
const EARSHOT = 14;
/** Beyond this, metres along the ground, a car is not drawn: it is behind a wall anyway. */
const DRAWN = 60;

const steel = new MeshStandardMaterial(libraryParameters('brushed-steel'));
const lining = new MeshStandardMaterial({ color: '#d8d2c6', roughness: 0.6 });
const floor = new MeshStandardMaterial({ color: '#2d2f33', roughness: 0.7 });
const light = new MeshStandardMaterial({
  color: '#fff6e6',
  emissive: '#fff1d6',
  emissiveIntensity: 1.6,
});
const unit = new BoxGeometry(1, 1, 1);
/** Scratch for the landing doors' instance matrices. */
const place = new Object3D();

function specOf(shaft: LiftShaft): LiftSpec {
  return {
    heights: shaft.stops.map((stop) => stop.y),
    speed: LIFT.speed,
    accel: LIFT.accel,
    doorTime: LIFT.doorTime,
    dwell: LIFT.dwell,
    chimeLead: LIFT.chimeLead,
  };
}

/** One box of the car, in the car's own frame: +z is out of the doors. */
function Part({
  material,
  at,
  size,
}: {
  readonly material: MeshStandardMaterial;
  readonly at: readonly [number, number, number];
  readonly size: readonly [number, number, number];
}): React.JSX.Element {
  return (
    <mesh
      geometry={unit}
      material={material}
      position={[at[0], at[1], at[2]]}
      scale={[size[0], size[1], size[2]]}
    />
  );
}

function CarView({
  car,
  viewerRef,
}: {
  readonly car: Car;
  readonly viewerRef: ViewerRef;
}): React.JSX.Element {
  const { shaft } = car;
  const root = useRef<Group>(null);
  const body = useRef<Group>(null);
  const leaves = useRef<(Mesh | null)[]>([]);
  const landing = useRef<InstancedMesh>(null);
  const w = shaft.car.width;
  const d = shaft.car.depth;
  const h = shaft.car.height;
  const door = shaft.door.width;
  const front = d / 2;

  useFrame(() => {
    const s = car.state;
    const viewer = viewerRef.current;
    const near = viewer !== null && Math.hypot(viewer.x - shaft.x, viewer.z - shaft.z) < DRAWN;
    if (root.current !== null) root.current.visible = near;
    if (!near) return;
    if (body.current !== null) body.current.position.y = s.y;
    const slide = (door / 2) * s.openness;
    const doors = landing.current;
    if (doors !== null) {
      /* Every landing's pair is shut but the one the car stands level with. */
      const level = s.v === 0 && s.target === null;
      shaft.stops.forEach((stop, i) => {
        const open = level && i === s.stop ? slide : 0;
        for (const side of [-1, 1]) {
          place.position.set(
            side * (door / 4 + open),
            stop.y + shaft.door.height / 2,
            shaft.landing - 0.08,
          );
          place.scale.set(door / 2, shaft.door.height, 0.04);
          place.updateMatrix();
          doors.setMatrixAt(i * 2 + (side < 0 ? 0 : 1), place.matrix);
        }
      });
      doors.instanceMatrix.needsUpdate = true;
    }
    leaves.current.forEach((leaf, i) => {
      if (leaf === null) return;
      const side = i % 2 === 0 ? -1 : 1;
      leaf.position.x = side * (door / 4 + slide);
    });
  });

  const leaf = (index: number, z: number): React.JSX.Element => (
    <mesh
      key={index}
      ref={(mesh) => {
        leaves.current[index] = mesh;
      }}
      geometry={unit}
      material={steel}
      position={[0, shaft.door.height / 2, z]}
      scale={[door / 2, shaft.door.height, 0.04]}
    />
  );

  return (
    <group ref={root} position={[shaft.x, 0, shaft.z]} rotation={[0, shaft.rotationY, 0]}>
      <group ref={body}>
        <Part material={floor} at={[0, 0.03, 0]} size={[w, 0.06, d]} />
        <Part material={lining} at={[0, h / 2, -d / 2]} size={[w, h, 0.05]} />
        <Part material={lining} at={[-w / 2, h / 2, 0]} size={[0.05, h, d]} />
        <Part material={lining} at={[w / 2, h / 2, 0]} size={[0.05, h, d]} />
        <Part material={steel} at={[0, h, 0]} size={[w, 0.06, d]} />
        <Part material={light} at={[0, h - 0.04, 0]} size={[w * 0.7, 0.02, d * 0.6]} />
        <Part material={steel} at={[0, 0.95, -d / 2 + 0.06]} size={[w * 0.8, 0.05, 0.05]} />
        {[0, 1].map((i) => leaf(i, front - 0.03))}
      </group>
      <instancedMesh
        ref={landing}
        args={[unit, steel, shaft.stops.length * 2]}
        frustumCulled={false}
      />
    </group>
  );
}

export interface LiftShaftsProps {
  readonly shafts: readonly LiftShaft[];
  /** The listener, for the chime and doors. */
  readonly viewerRef: ViewerRef;
}

export function LiftShafts({ shafts, viewerRef }: LiftShaftsProps): React.JSX.Element {
  const cars = useMemo<Car[]>(
    () =>
      shafts.map((shaft) => {
        const roll = nextRandom(createRng(seedFromString(shaft.id)));
        const start = Math.floor(roll.value * shaft.stops.length);
        const spec = specOf(shaft);
        return { shaft, spec, state: liftInit(spec, start), idle: 0, rng: roll.state };
      }),
    [shafts],
  );

  useEffect(() => {
    for (const car of cars) CARS.set(car.shaft.id, car);
    return () => {
      for (const car of cars) CARS.delete(car.shaft.id);
    };
  }, [cars]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const viewer = viewerRef.current;
    for (const car of cars) {
      const s = car.state;
      const resting =
        s.doors === 'shut' && s.target === null && s.carCalls.length + s.hallCalls.length === 0;
      car.idle = resting ? car.idle + dt : 0;
      if (car.idle > IDLE_CALL && car.shaft.stops.length > 1) {
        car.idle = 0;
        const roll = nextRandom(car.rng);
        car.rng = roll.state;
        const stop = Math.floor(roll.value * car.shaft.stops.length);
        car.state = liftCarCall(car.spec, car.state, stop);
      }
      const step = liftStep(car.spec, car.state, dt);
      car.state = step.state;
      if (step.events.length === 0 || viewer === null) continue;
      const near = Math.hypot(viewer.x - car.shaft.x, viewer.z - car.shaft.z) < EARSHOT;
      if (!near) continue;
      /* At the landing doors, on the car's level, so the engine places and occludes it. */
      const doors = {
        x: car.shaft.x + Math.sin(car.shaft.rotationY) * car.shaft.landing,
        y: step.state.y + 1.2,
        z: car.shaft.z + Math.cos(car.shaft.rotationY) * car.shaft.landing,
      };
      for (const event of step.events) {
        const { liftArrives, liftDoors } = BUILDING_SOUND;
        if (event.kind === 'chime') playAt(liftArrives.sound, doors, { cls: liftArrives.cls });
        if (event.kind === 'arrived') playAt(liftDoors.sound, doors, { cls: liftDoors.cls });
        if (event.kind === 'doors-shut') playAt('slideClose', doors, { cls: liftDoors.cls });
      }
    }
  });

  return (
    <>
      {cars.map((car) => (
        <CarView key={car.shaft.id} car={car} viewerRef={viewerRef} />
      ))}
    </>
  );
}
