/**
 * The traffic on a district's streets, drawn.
 *
 * All the behaviour is in `packages/sim/src/transit/traffic.ts` — lanes,
 * gaps, junctions, stopping for a raccoon — and this does two things with
 * it: step it by the frame's own elapsed time, and write the result into
 * five instanced meshes. Nothing here decides anything, which is why the
 * same seed gives the same street whatever device is drawing it.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { InstancedMesh } from 'three';
import { TRAFFIC } from '@roomate/content';
import {
  createTraffic,
  seedTraffic,
  stepTraffic,
  vehiclePose,
  type TrafficLane,
  type TrafficState,
} from '@roomate/sim';
import {
  CABIN_GEOMETRY,
  GLASS_MATERIAL,
  HULL_GEOMETRY,
  LAMPS_PER_VEHICLE,
  VEHICLE_GEOMETRY,
  VEHICLE_MATERIAL,
  WHEEL_GEOMETRY,
  WHEELS_PER_VEHICLE,
  WHEEL_MATERIAL,
  writeFleet,
  type DrawnVehicle,
} from './fleet.ts';

export interface TrafficSample {
  readonly moving: number;
  readonly onRoad: number;
  /** Vehicles standing still: queued, or waiting for a raccoon to cross. */
  readonly waiting: number;
  /**
   * Whole metres the fleet has covered since the street came into view.
   *
   * A number that only goes up, so "is the traffic actually moving" is a
   * question that can be answered from outside without comparing pictures —
   * which on a software renderer compares the renderer as much as the road.
   */
  readonly movedM: number;
}

export interface TrafficProps {
  readonly lanes: readonly TrafficLane[];
  /** The district's seed, so traffic replays with the street it runs on. */
  readonly seed: string;
  /**
   * The vehicles standing at the kerb, which never move.
   *
   * They go into the same five meshes as the moving ones: a parked car and
   * a driving car are the same object with the same silhouette, and the
   * street pays for both of them once. See `parked.ts`.
   */
  readonly parked?: readonly DrawnVehicle[];
  /** Sim hour, 0 to 24. How much traffic is out follows it. */
  readonly hours: number;
  /** Raccoons the traffic must not hit, read every frame. */
  readonly walkersRef?: { readonly current: readonly { readonly x: number; readonly z: number }[] };
  /** For the harness read-out. Called at most a few times a second. */
  readonly onSample?: (sample: TrafficSample) => void;
}

/** Shared, so a caller with no parked cars does not make a new array a render. */
const EMPTY: readonly DrawnVehicle[] = [];

export function Traffic({
  lanes,
  seed,
  hours,
  parked = EMPTY,
  walkersRef,
  onSample,
}: TrafficProps): React.JSX.Element {
  /* Room for every parked vehicle as well, so a busy hour never pushes one
     of them out of the fleet and leaves a gap at the kerb. The parked ones
     take the first slots and are written once; the moving fleet has the
     rest and is the only part rewritten each frame. */
  const capacity = TRAFFIC.maxVehicles + parked.length;
  /* A street has eighteen lanes and the fleet is stepped every frame, so
     finding a vehicle's lane by scanning the list was forty searches of
     eighteen, sixty times a second, to answer a question that never
     changes. */
  const laneById = useMemo(() => new Map(lanes.map((lane) => [lane.id, lane])), [lanes]);
  /* Filled and emptied in place: a fresh array of vehicles every frame is
     rubbish for the collector to clear on a phone. */
  const moving = useRef<DrawnVehicle[]>([]);
  const hull = useRef<InstancedMesh>(null);
  const cabin = useRef<InstancedMesh>(null);
  const glass = useRef<InstancedMesh>(null);
  const wheel = useRef<InstancedMesh>(null);
  const lamp = useRef<InstancedMesh>(null);
  const hoursRef = useRef(hours);
  const sampled = useRef(0);
  const movedM = useRef(0);
  const drawn = useRef<DrawnVehicle[]>([]);

  /*
   * The road is filled once, for the hour it is, so the player does not
   * watch traffic trickle on from one end of the street. After that the
   * step keeps the number right as the hour moves, and the fleet is only
   * started again if the district itself changes.
   */
  const openingHour = useRef(hours);
  const first = useMemo(
    () => seedTraffic(createTraffic(seed), lanes, openingHour.current),
    [seed, lanes],
  );
  const state = useRef<TrafficState>(first);
  useEffect(() => {
    state.current = first;
  }, [first]);

  /* The hour moves while the player stands there; the fleet does not restart. */
  useEffect(() => {
    hoursRef.current = hours;
  }, [hours]);

  /* The kerb, written once. Nothing parked moves, so nothing parked needs a
     matrix composed for it sixty times a second. */
  useEffect(() => {
    writeFleet(
      {
        hull: hull.current,
        cabin: cabin.current,
        glass: glass.current,
        wheel: wheel.current,
        lamp: lamp.current,
      },
      parked,
      0,
      parked.length,
    );
  }, [parked]);

  useFrame((_, delta) => {
    const walkers = walkersRef?.current ?? [];
    state.current = stepTraffic(state.current, lanes, delta, {
      hour: hoursRef.current,
      walkers,
    });

    const fleet = moving.current;
    fleet.length = 0;
    let going = 0;
    let waiting = 0;
    for (const vehicle of state.current.vehicles) {
      const lane = laneById.get(vehicle.laneId);
      if (lane === undefined) continue;
      const pose = vehiclePose(lane, vehicle);
      fleet.push({
        x: pose.x,
        z: pose.z,
        facing: pose.facing,
        kindId: vehicle.kindId,
        colour: vehicle.colour,
      });
      if (vehicle.speedMps > 0.4) going += 1;
      movedM.current += vehicle.speedMps * delta;
      if (vehicle.speedMps < 0.2) waiting += 1;
    }
    drawn.current = fleet;
    writeFleet(
      {
        hull: hull.current,
        cabin: cabin.current,
        glass: glass.current,
        wheel: wheel.current,
        lamp: lamp.current,
      },
      fleet,
      parked.length,
      capacity,
    );

    if (onSample === undefined) return;
    sampled.current += delta;
    if (sampled.current < 0.5) return;
    sampled.current = 0;
    onSample({
      moving: going,
      waiting,
      onRoad: fleet.length,
      movedM: Math.round(movedM.current),
    });
  });

  return (
    <group>
      <instancedMesh
        ref={hull}
        args={[HULL_GEOMETRY, VEHICLE_MATERIAL, capacity]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={cabin}
        args={[CABIN_GEOMETRY, VEHICLE_MATERIAL, capacity]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={glass}
        args={[VEHICLE_GEOMETRY, GLASS_MATERIAL, capacity]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={wheel}
        args={[WHEEL_GEOMETRY, WHEEL_MATERIAL, capacity * WHEELS_PER_VEHICLE]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={lamp}
        args={[VEHICLE_GEOMETRY, VEHICLE_MATERIAL, capacity * LAMPS_PER_VEHICLE]}
        frustumCulled={false}
      />
    </group>
  );
}
