/**
 * The traffic on a district's streets, drawn.
 *
 * All the behaviour is in `packages/sim/src/transit/traffic.ts` — lanes,
 * gaps, junctions, stopping for a raccoon — and this does two things with
 * it: step it by the frame's own elapsed time, and write the result into
 * the vehicle fleet's five draws. Nothing here decides anything, which is why the
 * same seed gives the same street whatever device is drawing it.
 */

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  CLOCK,
  TRAFFIC,
  VEHICLE_LOOK,
  VEHICLE_SHAPE,
  lampsOnAt,
  vehicleKind,
} from '@roomate/content';
import {
  clearOfFeet,
  createTraffic,
  footprintBounds,
  seedTraffic,
  stepTraffic,
  trafficCapacity,
  vehiclePose,
  type Bounds,
  type SignalNode,
  type TrafficLane,
  type TrafficState,
} from '@roomate/sim';
import { TrafficEar } from '../../audio/TrafficEar.tsx';
import { playAt } from '../../audio/engine/engine.ts';
import { outlineOf, type OutlinePoint } from './asking.ts';
import { atWheel } from '../../scene/camera/driveLens.ts';
import { characterSpots, type CharacterSpot } from '../presence/characterSpots.ts';
import {
  reportRolling,
  reportStill,
  reportVehicles,
  useVehicleSource,
  vehicleBox,
} from '../presence/vehicleFootprints.ts';
import type { DrawnVehicle } from '../vehicle/drawn.ts';
import { VehicleFleetMesh, useFleetHandle } from '../vehicle/VehicleFleet.tsx';
import { Ploughs } from '../life/Ploughs.tsx';
import { paintSkyAt } from '../vehicle/paintSky.ts';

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
  /**
   * The closest any moving vehicle's body has come to anybody in the road
   * since the street came into view, metres; below zero is an overlap. It
   * is the one number that proves nothing drove through anybody.
   */
  readonly clearestM: number;
}

export interface TrafficProps {
  readonly lanes: readonly TrafficLane[];
  /** The district's seed, so traffic replays with the street it runs on. */
  readonly seed: string;
  /**
   * The vehicles standing at the kerb, which never move.
   *
   * They go into the same five draws as the moving ones: a parked car and
   * a driving car are the same object with the same silhouette, and the
   * street pays for both of them once. See `parked.ts`.
   */
  readonly parked?: readonly DrawnVehicle[];
  /** Sim hour, 0 to 24. How much traffic is out follows it. */
  readonly hours: number;
  /**
   * The road network's signalled junctions (`districtRoadNetwork`), whose
   * poles `TrafficSignals` draws. Left out, every crossing has lights.
   */
  readonly signals?: readonly SignalNode[];
  /**
   * Where the player is standing, read every frame.
   *
   * Only so a vehicle far down the Row can swap to its far shell, and one
   * past the end of the street is not drawn at all: see `VEHICLE_LOOK`. Nothing about the traffic's
   * behaviour depends on where anybody is looking.
   */
  readonly viewerRef?: { readonly current: { readonly x: number; readonly z: number } };
  /**
   * Raccoons the traffic must not hit, read every frame, on top of every
   * character the scene reports (`characterSpots`): the player, remote
   * players, the crowd and any staged cast all count without being listed.
   */
  readonly walkersRef?: { readonly current: readonly { readonly x: number; readonly z: number }[] };
  /**
   * The vehicle the player is driving, read every frame, or null.
   *
   * It goes into a slot of its own at the end of the moving range, so a car
   * with a raccoon in it is drawn by the same five draws as everything
   * else on the road: a drive costs no draw call. See `DriveSeat`.
   */
  readonly drivenRef?: { readonly current: DrawnVehicle | null };
  /**
   * Metres round the camera no moving vehicle is drawn in, or 0. Only the
   * showcase film sets it: its lens stands in a lane, and a car driving
   * through the lens is a black frame, never a shot. The traffic still
   * drives; it is only not drawn there.
   */
  readonly lensClearM?: number;
  /** A snow day: some pickups run as ploughs (`world/life/Ploughs.tsx`). */
  readonly snow?: boolean;
  /**
   * Signal seconds now, read every frame: the same running clock the heads
   * on the poles read (`DistrictView`'s `signalClockRef`). Left out, the
   * lights run on `hours`.
   */
  readonly clockRef?: { readonly current: number };
  /** For the harness read-out. Called at most a few times a second. */
  readonly onSample?: (sample: TrafficSample) => void;
}

/** The shortest way round from one heading to another, in radians. */
function angleBetween(from: number, to: number): number {
  const turn = ((((to - from) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return turn;
}

/** A turn sharper than this, in radians of steer, shows an indicator. */
const INDICATE_STEER = 0.06;

/** Slower than this a car counts as stopped, and its brake lamps stay lit. */
const STOPPED_MPS = 0.2;
/** Slower than this the lens goes round it: it is stopping beside him, or just setting off. */
const CRAWLS_MPS = 2.5;

/*
 * A driver who sounds the horn also flashes the headlamps: the gesture a
 * raccoon in the road can see from in front of the car.
 */
const FLASH = TRAFFIC.yieldCorridor;

/** Shared, so a caller with no parked cars does not make a new array a render. */
const EMPTY: readonly DrawnVehicle[] = [];

export function Traffic({
  lanes,
  seed,
  hours,
  signals,
  parked = EMPTY,
  walkersRef,
  viewerRef,
  drivenRef,
  onSample,
  lensClearM = 0,
  snow = false,
  clockRef,
}: TrafficProps): React.JSX.Element {
  /*
   * Room for every parked vehicle as well, so a busy hour never pushes one
   * of them out of the fleet and leaves a gap at the kerb.
   *
   * The moving fleet takes the first slots and is rewritten every frame;
   * the parked rows take the rest and are rewritten only when the player
   * has walked a few metres, which is when one of them may change shell or
   * come into range. One slot over the road's own cap is kept for the car
   * the player is driving: it is written every frame like the moving
   * fleet, and it must not be able to push a vehicle off the road.
   */
  const road = useMemo(() => trafficCapacity(lanes), [lanes]);
  const capacity = road + 1 + parked.length;
  const firstParked = road + 1;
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
   * How far each vehicle's wheels have turned, how hard its front pair is
   * over and how fast it was going a frame ago, kept by id between frames.
   * All three are pictures of motion rather than part of it, so none
   * belongs in the sim: the wheels follow the metres covered, the steer
   * follows the change in heading when a vehicle takes a junction, and the
   * brake lamps follow the speed dropping.
   */
  const spins = useRef(new Map<number, number>());
  const steers = useRef(new Map<number, { facing: number; steer: number }>());
  const speeds = useRef(new Map<number, number>());
  /* Seconds left of each honking driver's flash, by vehicle id. */
  const flashes = useRef(new Map<number, number>());
  /* The walkers handed in plus every character reported, filled in place. */
  const everyone = useRef<CharacterSpot[]>([]);
  const outline = useRef<OutlinePoint[]>([]);
  /* Every vehicle's footprint, for walkers to step against: the kerb's once,
     the road's every frame. */
  const footprintSource = useVehicleSource('traffic');
  const kerb = useMemo(
    () =>
      parked.map((vehicle) => {
        const kind = vehicleKind(vehicle.kindId);
        return footprintBounds(vehicle.x, vehicle.z, vehicle.facing, kind.length, kind.width);
      }),
    [parked],
  );
  const footprints = useRef<Bounds[]>([]);
  const hoursRef = useRef(hours);
  const sampled = useRef(0);
  const movedM = useRef(0);
  const clearestM = useRef(Number.POSITIVE_INFINITY);
  /* The lights' clock, in seconds: exactly what `DistrictView` hands the
     poles (`hour * CLOCK.secondsPerSimHour`), so a car stops on the red a
     pole shows. It moves when the street's hour does. */
  const clock = useRef(hours * CLOCK.secondsPerSimHour);
  /* Frame time, for the indicators' blink, which must not wait on the hour. */
  const blink = useRef(0);
  /* Where the player stood when the kerb was last written, and how many
     kinds the fleet had built by then: a parked kind still being lofted is
     left out of that write, so the kerb is written again once it exists. */
  const writtenAt = useRef<{ readonly x: number; readonly z: number } | null>(null);
  const writtenKinds = useRef(0);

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
  /* False until the new road has been cleared of anybody already standing in it. */
  const opened = useRef(false);
  useEffect(() => {
    state.current = first;
    opened.current = false;
  }, [first]);

  /* The hour moves while the player stands there; the fleet does not restart. */
  useEffect(() => {
    hoursRef.current = hours;
  }, [hours]);

  /*
   * The kerb, written. Nothing parked moves, so nothing parked needs a
   * matrix composed for it sixty times a second — only when the player has
   * walked far enough for one of them to change shell.
   */
  const writeParked = useCallback(
    (viewer: { readonly x: number; readonly z: number } | undefined): void => {
      const fleet = fleetMeshes.current;
      if (fleet === null) return;
      fleet.write(parked, firstParked, firstParked + parked.length, viewer);
      writtenKinds.current = fleet.builtKinds;
      writtenAt.current = viewer === undefined ? null : { x: viewer.x, z: viewer.z };
    },
    [parked, firstParked, fleetMeshes],
  );

  useEffect(() => {
    writeParked(viewerRef?.current);
  }, [writeParked, viewerRef]);

  useFrame(({ camera }, delta) => {
    clock.current = clockRef?.current ?? hoursRef.current * CLOCK.secondsPerSimHour;
    blink.current += delta;
    const walkers = everyone.current;
    walkers.length = 0;
    for (const walker of walkersRef?.current ?? []) walkers.push(walker);
    for (const spot of characterSpots()) walkers.push(spot);
    /* The player's car is its whole outline to them, not just the driver in it. */
    const his = atWheel.car;
    if (his !== null) walkers.push(...outlineOf(his, outline.current));
    if (!opened.current && walkers.length > 0) {
      opened.current = true;
      state.current = clearOfFeet(state.current, lanes, walkers);
    }
    state.current = stepTraffic(state.current, lanes, delta, {
      hour: hoursRef.current,
      walkers,
      clockSeconds: clock.current,
      ...(signals === undefined ? {} : { signals }),
    });

    const night = lampsOnAt(hoursRef.current);
    const levels = VEHICLE_LOOK.levels;
    const head = night ? levels.headNight : levels.headDay;
    const tailLit = night ? levels.tailNight : levels.tailDay;
    for (const id of state.current.honks ?? []) flashes.current.set(id, FLASH.flashSeconds);
    const fleet = moving.current;
    fleet.length = 0;
    let going = 0;
    let waiting = 0;
    for (const vehicle of state.current.vehicles) {
      const lane = laneById.get(vehicle.laneId);
      if (lane === undefined) continue;
      const pose = vehiclePose(lane, vehicle);
      if (
        lensClearM > 0 &&
        Math.hypot(pose.x - camera.position.x, pose.z - camera.position.z) < lensClearM
      ) {
        continue;
      }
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
      const before = speeds.current.get(vehicle.id) ?? vehicle.speedMps;
      speeds.current.set(vehicle.id, vehicle.speedMps);
      const braking = vehicle.speedMps < STOPPED_MPS || vehicle.speedMps < before - 0.01;
      const flash = flashes.current.get(vehicle.id) ?? 0;
      if (flash > 0) {
        if (flash === FLASH.flashSeconds)
          playAt('hornCar', { x: pose.x, y: 1, z: pose.z }, { cls: 'large' });
        flashes.current.set(vehicle.id, flash - delta);
      } else if (flash < 0) {
        flashes.current.delete(vehicle.id);
      }
      const flashing = flash > 0 && Math.floor(flash * FLASH.flashRate) % 2 === 0;
      fleet.push({
        x: pose.x,
        z: pose.z,
        facing: pose.facing,
        kindId: vehicle.kindId,
        colour: vehicle.colour,
        spin,
        steer: eased,
        lamps: {
          head: flashing ? FLASH.flashLevel : head,
          tail: braking ? levels.brake : tailLit,
          indicator: eased > INDICATE_STEER ? 'left' : eased < -INDICATE_STEER ? 'right' : 'none',
          reverse: false,
        },
        sound: { id: vehicle.id, speedMps: vehicle.speedMps },
      });
      if (onSample !== undefined) {
        const fx = Math.sin(pose.facing);
        const fz = Math.cos(pose.facing);
        for (const walker of walkers) {
          const dx = walker.x - pose.x;
          const dz = walker.z - pose.z;
          const clear = Math.max(
            Math.abs(dx * fx + dz * fz) - kind.length / 2,
            Math.abs(dx * fz - dz * fx) - kind.width / 2,
          );
          if (clear < clearestM.current) clearestM.current = clear;
        }
      }
      if (vehicle.speedMps > 0.4) going += 1;
      movedM.current += vehicle.speedMps * delta;
      if (vehicle.speedMps < STOPPED_MPS) waiting += 1;
    }
    /* Ids of vehicles that left the road are forgotten with them, so the
       three maps never outgrow the fleet. */
    if (spins.current.size > fleet.length * 2 + 8) {
      const live = new Set(state.current.vehicles.map((vehicle) => vehicle.id));
      for (const map of [spins.current, steers.current, speeds.current, flashes.current]) {
        for (const id of map.keys()) if (!live.has(id)) map.delete(id);
      }
    }
    const solid = footprints.current;
    solid.length = 0;
    for (const vehicle of fleet) {
      const kind = vehicleKind(vehicle.kindId);
      solid.push(footprintBounds(vehicle.x, vehicle.z, vehicle.facing, kind.length, kind.width));
    }
    for (const box of kerb) solid.push(box);
    reportVehicles(footprintSource, solid);
    reportStill(
      footprintSource,
      fleet.filter(({ sound }) => (sound?.speedMps ?? 0) < CRAWLS_MPS).map(vehicleBox),
    );
    reportRolling(
      footprintSource,
      fleet.flatMap(({ x, z, facing, kindId, sound }) => {
        const speedMps = sound?.speedMps ?? 0;
        const { length, width } = vehicleKind(kindId);
        return speedMps < STOPPED_MPS ? [] : [{ x, z, facing, length, width, speedMps }];
      }),
    );
    /* How many of the road's own are out, counted before the player's car
       joins the list: the read-out is about the traffic, not about them. */
    const onRoad = fleet.length;
    /* The player's own, last in the moving range so it lands in the spare
       slot however busy the road is. */
    const driven = drivenRef?.current ?? null;
    if (driven !== null) fleet.push(driven);
    const viewer = viewerRef?.current;
    if (parked.length > 0) {
      const was = writtenAt.current;
      const walked =
        viewer !== undefined &&
        (was === null ||
          Math.hypot(viewer.x - was.x, viewer.z - was.z) > VEHICLE_SHAPE.detailStepM);
      if (walked || fleetMeshes.current?.builtKinds !== writtenKinds.current) writeParked(viewer);
    }
    fleetMeshes.current?.write(fleet, 0, firstParked, viewer, blink.current);

    if (onSample === undefined) return;
    sampled.current += delta;
    if (sampled.current < 0.5) return;
    sampled.current = 0;
    onSample({
      moving: going,
      waiting,
      onRoad,
      movedM: Math.round(movedM.current),
      clearestM: clearestM.current,
    });
  });

  return (
    <>
      <VehicleFleetMesh capacity={capacity} handle={fleetMeshes} sky={paintSkyAt(hours)} />
      {/* The nearest few engines, heard where they are (Lane 16). */}
      <TrafficEar fleetRef={moving} />
      {snow && <Ploughs fleetRef={moving} capacity={road} />}
    </>
  );
}
