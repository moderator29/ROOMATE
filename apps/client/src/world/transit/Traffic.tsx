/**
 * The traffic on a district's streets, drawn.
 *
 * All the behaviour is in `packages/sim/src/transit/traffic.ts` — lanes,
 * gaps, junctions, stopping for a raccoon — and this does two things with
 * it: step it by the frame's own elapsed time, and write the result into
 * five instanced meshes. Nothing here decides anything, which is why the
 * same seed gives the same street whatever device is drawing it.
 */

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { TRAFFIC, VEHICLE_SHAPE, vehicleKind } from '@roomate/content';
import {
  createTraffic,
  seedTraffic,
  stepTraffic,
  vehiclePose,
  type TrafficLane,
  type TrafficState,
} from '@roomate/sim';
import { FleetParts, useFleetHandle } from './FleetParts.tsx';
import { TrafficEar } from '../../audio/TrafficEar.tsx';
import { setFleetCounts, writeFleet, type DrawnVehicle } from './fleet.ts';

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
  /**
   * Where the player is standing, read every frame.
   *
   * Only so a vehicle far down the Row can drop its bumper and its door
   * seams: see `VEHICLE_SHAPE.detailM`. Nothing about the traffic's
   * behaviour depends on where anybody is looking.
   */
  readonly viewerRef?: { readonly current: { readonly x: number; readonly z: number } };
  /** Raccoons the traffic must not hit, read every frame. */
  readonly walkersRef?: { readonly current: readonly { readonly x: number; readonly z: number }[] };
  /**
   * The vehicle the player is driving, read every frame, or null.
   *
   * It goes into a slot of its own at the end of the moving range, so a car
   * with a raccoon in it is drawn by the same eight meshes as everything
   * else on the road: a drive costs no draw call. See `DriveSeat`.
   */
  readonly drivenRef?: { readonly current: DrawnVehicle | null };
  /** For the harness read-out. Called at most a few times a second. */
  readonly onSample?: (sample: TrafficSample) => void;
}

/** The shortest way round from one heading to another, in radians. */
function angleBetween(from: number, to: number): number {
  const turn = ((((to - from) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return turn;
}

/** Shared, so a caller with no parked cars does not make a new array a render. */
const EMPTY: readonly DrawnVehicle[] = [];

export function Traffic({
  lanes,
  seed,
  hours,
  parked = EMPTY,
  walkersRef,
  viewerRef,
  drivenRef,
  onSample,
}: TrafficProps): React.JSX.Element {
  /*
   * Room for every parked vehicle as well, so a busy hour never pushes one
   * of them out of the fleet and leaves a gap at the kerb.
   *
   * The moving fleet takes the first slots and is rewritten every frame;
   * the parked rows take the rest, sorted by how far they are from the
   * player and rewritten only when the player has walked a few metres.
   * That order is what lets the renderer be told to stop part-way down the
   * list: see `setFleetCounts`.
   */
  /* One slot over the road's own cap, kept for the car the player is
     driving: it is written every frame like the moving fleet, and it must
     not be able to push a vehicle out of the road to make room. */
  const capacity = TRAFFIC.maxVehicles + 1 + parked.length;
  const firstParked = TRAFFIC.maxVehicles + 1;
  /* A street has eighteen lanes and the fleet is stepped every frame, so
     finding a vehicle's lane by scanning the list was forty searches of
     eighteen, sixty times a second, to answer a question that never
     changes. */
  const laneById = useMemo(() => new Map(lanes.map((lane) => [lane.id, lane])), [lanes]);
  /* Filled and emptied in place: a fresh array of vehicles every frame is
     rubbish for the collector to clear on a phone. */
  const moving = useRef<DrawnVehicle[]>([]);
  const fleetMeshes = useFleetHandle();
  /*
   * How far each vehicle's wheels have turned and how hard its front pair
   * is over, kept by id between frames. Both are pictures of motion rather
   * than part of it, so neither belongs in the sim: the wheels follow the
   * metres covered, and the steer follows the change in heading when a
   * vehicle takes a junction, easing back to straight on a straight road.
   */
  const spins = useRef(new Map<number, number>());
  const steers = useRef(new Map<number, { facing: number; steer: number }>());
  const hoursRef = useRef(hours);
  const sampled = useRef(0);
  const movedM = useRef(0);
  const drawn = useRef<DrawnVehicle[]>([]);
  /* Where the player stood when the parked rows were last sorted, and what
     that sort found: how many are worth drawing at all, and how many of
     those are near enough to wear their small parts. */
  const sortedAt = useRef<{ readonly x: number; readonly z: number } | null>(null);
  const parkedDrawn = useRef(parked.length);
  const parkedNear = useRef(parked.length);
  const byDistance = useRef<DrawnVehicle[]>([]);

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

  /*
   * The kerb, sorted and written. Nothing parked moves, so nothing parked
   * needs a matrix composed for it sixty times a second — only when the
   * player has walked far enough for the order to be wrong.
   */
  const sortParked = useCallback(
    (viewer: { readonly x: number; readonly z: number } | undefined): void => {
      const order = byDistance.current;
      order.length = 0;
      for (const vehicle of parked) order.push(vehicle);
      if (viewer !== undefined) {
        order.sort(
          (a, b) =>
            Math.hypot(a.x - viewer.x, a.z - viewer.z) - Math.hypot(b.x - viewer.x, b.z - viewer.z),
        );
      }
      let drawnCount = order.length;
      let nearCount = order.length;
      if (viewer !== undefined) {
        drawnCount = 0;
        nearCount = 0;
        for (const vehicle of order) {
          const away = Math.hypot(vehicle.x - viewer.x, vehicle.z - viewer.z);
          if (away > VEHICLE_SHAPE.farM) break;
          drawnCount += 1;
          if (away < VEHICLE_SHAPE.detailM) nearCount += 1;
        }
      }
      parkedDrawn.current = drawnCount;
      parkedNear.current = nearCount;
      writeFleet(fleetMeshes.current, order, firstParked, firstParked + order.length, viewer);
      sortedAt.current = viewer === undefined ? null : { x: viewer.x, z: viewer.z };
    },
    [parked, firstParked, fleetMeshes],
  );

  useEffect(() => {
    sortParked(viewerRef?.current);
  }, [sortParked, viewerRef]);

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
      const kind = vehicleKind(vehicle.kindId);
      /* Radians the wheel has turned: the metres covered over its radius. */
      const spin =
        (spins.current.get(vehicle.id) ?? 0) + (vehicle.speedMps * delta) / kind.wheelRadius;
      spins.current.set(vehicle.id, spin % (Math.PI * 2));
      const was = steers.current.get(vehicle.id);
      const turn = was === undefined ? 0 : angleBetween(was.facing, pose.facing);
      const wanted = Math.max(-VEHICLE_SHAPE.steerMax, Math.min(VEHICLE_SHAPE.steerMax, turn * 4));
      const eased =
        (was?.steer ?? 0) +
        (wanted - (was?.steer ?? 0)) * Math.min(1, delta * VEHICLE_SHAPE.steerEase);
      steers.current.set(vehicle.id, { facing: pose.facing, steer: eased });
      fleet.push({
        x: pose.x,
        z: pose.z,
        facing: pose.facing,
        kindId: vehicle.kindId,
        colour: vehicle.colour,
        spin,
        steer: eased,
        sound: { id: vehicle.id, speedMps: vehicle.speedMps },
      });
      if (vehicle.speedMps > 0.4) going += 1;
      movedM.current += vehicle.speedMps * delta;
      if (vehicle.speedMps < 0.2) waiting += 1;
    }
    /* How many of the road's own are out, counted before the player's car
       joins the list: the read-out is about the traffic, not about them. */
    const onRoad = fleet.length;
    /* The player's own, last in the moving range so it lands in the spare
       slot however busy the road is. */
    const driven = drivenRef?.current ?? null;
    if (driven !== null) fleet.push(driven);
    drawn.current = fleet;
    const viewer = viewerRef?.current;
    if (viewer !== undefined && parked.length > 0) {
      const was = sortedAt.current;
      if (
        was === null ||
        Math.hypot(viewer.x - was.x, viewer.z - was.z) > VEHICLE_SHAPE.detailStepM
      ) {
        sortParked(viewer);
      }
    }
    writeFleet(fleetMeshes.current, fleet, 0, firstParked, viewer);
    /* Only the slots with something near in them are drawn: the far half of
       a hundred parked cars costs nothing, and their bumpers cost nothing
       either. */
    setFleetCounts(
      fleetMeshes.current,
      firstParked + parkedDrawn.current,
      firstParked + parkedNear.current,
    );

    if (onSample === undefined) return;
    sampled.current += delta;
    if (sampled.current < 0.5) return;
    sampled.current = 0;
    onSample({
      moving: going,
      waiting,
      onRoad,
      movedM: Math.round(movedM.current),
    });
  });

  return (
    <>
      <FleetParts capacity={capacity} handle={fleetMeshes} />
      {/* The nearest few engines, heard where they are (Lane 16). */}
      <TrafficEar fleetRef={drawn} />
    </>
  );
}
