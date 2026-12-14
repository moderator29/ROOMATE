/**
 * Lane 12's traffic, drawn with Lane 19's designed vehicles: a drop-in for
 * `world/transit/Traffic.tsx`, with the same props and the same behaviour.
 *
 * The sim is untouched and stepped exactly as `Traffic` steps it (lanes,
 * gaps, junctions, stopping for a raccoon, the player's own car in its
 * spare slot, the parked rows). Only the drawing changes: every vehicle of a
 * kind that has a designed model (`KIND_DESIGN`) goes to the instanced
 * `TrafficField` at the middle and far distance and to the `NearPool` beside
 * the camera; the kinds not designed yet (the coach and the two-wheelers)
 * keep the old fleet meshes until Lane 19 builds them.
 *
 * The switch, one line in each scene that draws traffic:
 *
 *   world/StreetScene.tsx and world/preview/DistrictPreview.tsx:
 *     import { Traffic } from './transit/Traffic.tsx';
 *   becomes
 *     import { DesignedTraffic as Traffic } from './vehicle/design/DesignedTraffic.tsx';
 *   (from `preview/`, the path starts `../vehicle/`).
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  designById,
  TRAFFIC,
  VEHICLE_SHAPE,
  vehicleKind,
  type VehicleDesign,
  type VehicleKindId,
} from '@roomate/content';
import {
  createTraffic,
  seedTraffic,
  stepTraffic,
  vehiclePose,
  type TrafficState,
} from '@roomate/sim';
import { FleetParts, useFleetHandle } from '../../transit/FleetParts.tsx';
import { setFleetCounts, writeFleet, type DrawnVehicle } from '../../transit/fleet.ts';
import type { TrafficProps } from '../../transit/Traffic.tsx';
import { NearPool } from './nearPool.ts';
import { type TrafficCar, TrafficField } from './traffic.ts';

/** Which designed model draws each of the sim's vehicle kinds. */
const KIND_DESIGN: Partial<Readonly<Record<VehicleKindId, string>>> = {
  compact: 'pebble-dot',
  hatchback: 'pebble-dot',
  sedan: 'halcyra-ledger',
  family: 'wrenmoor-common',
  suv: 'ironvale-ridge',
  'large-suv': 'ironvale-ridge',
  pickup: 'ironvale-furrow',
  van: 'everyway-hauler',
  delivery: 'everyway-hauler',
  flagcar: 'everyway-fare',
};

const DESIGN_OF = new Map<VehicleKindId, VehicleDesign>();
for (const [kind, id] of Object.entries(KIND_DESIGN) as [VehicleKindId, string][]) {
  const design = designById(id);
  if (design !== undefined) DESIGN_OF.set(kind, design);
}
const DESIGNS: readonly VehicleDesign[] = [...new Set(DESIGN_OF.values())];

/**
 * A paint from the maker's range for a sim colour: the sim's palette picks
 * the car's colour, so the same car is the same paint on every device.
 */
function paintIndex(colour: string): number {
  let hash = 0;
  for (const ch of colour) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return hash;
}

function asCar(vehicle: DrawnVehicle, design: VehicleDesign): TrafficCar {
  return {
    design,
    x: vehicle.x,
    z: vehicle.z,
    yaw: vehicle.facing,
    paint: paintIndex(vehicle.colour),
    ...(vehicle.spin === undefined ? {} : { spin: vehicle.spin }),
    ...(vehicle.steer === undefined ? {} : { steer: vehicle.steer }),
  };
}

/** Lamps come on after dark, by the sim hour. */
const dark = (hour: number): boolean => hour < 6.5 || hour > 18.75;

/** The shortest way round from one heading to another, in radians. */
function angleBetween(from: number, to: number): number {
  return ((((to - from) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
}

const EMPTY: readonly DrawnVehicle[] = [];

/** With `?debug=1` the street publishes what it drew, for the shooting scripts. */
const DEBUG = new URLSearchParams(window.location.search).has('debug');

declare global {
  interface Window {
    __designedTraffic?: {
      readonly designed: number;
      readonly near: number;
      readonly older: number;
      readonly fieldDrawCalls: number;
    };
  }
}

export function DesignedTraffic({
  lanes,
  seed,
  hours,
  parked = EMPTY,
  walkersRef,
  viewerRef,
  drivenRef,
  onSample,
}: TrafficProps): React.JSX.Element {
  const { camera } = useThree();
  const roadCap = TRAFFIC.maxVehicles + 1;
  const field = useMemo(
    () => new TrafficField(DESIGNS, roadCap + parked.length),
    [roadCap, parked.length],
  );
  const pool = useMemo(() => new NearPool(DESIGNS), []);
  useEffect(() => () => field.dispose(), [field]);
  useEffect(() => () => pool.dispose(), [pool]);
  /* The whole near models are built one at a time when the browser is idle
     (a quarter of a second each); until one is ready, its cars stay in the
     field even beside the camera. */
  useEffect(() => {
    let handle = 0;
    let stopped = false;
    const next = (): void => {
      if (stopped || !pool.buildNext()) return;
      handle = window.setTimeout(() => requestIdleCallback(next, { timeout: 4000 }), 400);
    };
    handle = window.setTimeout(() => requestIdleCallback(next, { timeout: 4000 }), 1500);
    return () => {
      stopped = true;
      window.clearTimeout(handle);
    };
  }, [pool]);

  /* The kinds not designed yet ride on the old fleet meshes. */
  const legacyParked = useMemo(() => parked.filter((v) => !DESIGN_OF.has(v.kindId)), [parked]);
  const designedParked = useMemo(
    () =>
      parked.flatMap((v) => {
        const design = DESIGN_OF.get(v.kindId);
        return design === undefined ? [] : [asCar(v, design)];
      }),
    [parked],
  );
  const legacyCapacity = roadCap + legacyParked.length;
  const fleetMeshes = useFleetHandle();
  useEffect(() => {
    writeFleet(fleetMeshes.current, legacyParked, roadCap, legacyCapacity, viewerRef?.current);
  }, [fleetMeshes, legacyParked, roadCap, legacyCapacity, viewerRef]);

  const laneById = useMemo(() => new Map(lanes.map((lane) => [lane.id, lane])), [lanes]);
  const openingHour = useRef(hours);
  const first = useMemo(
    () => seedTraffic(createTraffic(seed), lanes, openingHour.current),
    [seed, lanes],
  );
  const state = useRef<TrafficState>(first);
  useEffect(() => {
    state.current = first;
  }, [first]);
  const hoursRef = useRef(hours);
  useEffect(() => {
    hoursRef.current = hours;
    const lights = dark(hours);
    field.setLamps({ lights, brake: false });
    pool.setLamps({ lights, brake: false, indicator: 'none', blinkOn: false, reverse: false });
  }, [hours, field, pool]);

  const spins = useRef(new Map<number, number>());
  const steers = useRef(new Map<number, { facing: number; steer: number }>());
  const cars = useRef<TrafficCar[]>([]);
  const legacy = useRef<DrawnVehicle[]>([]);
  const sampled = useRef(0);
  const movedM = useRef(0);

  useFrame((_, delta) => {
    state.current = stepTraffic(state.current, lanes, delta, {
      hour: hoursRef.current,
      walkers: walkersRef?.current ?? [],
    });
    const list = cars.current;
    const old = legacy.current;
    list.length = 0;
    old.length = 0;
    let going = 0;
    let waiting = 0;
    for (const vehicle of state.current.vehicles) {
      const lane = laneById.get(vehicle.laneId);
      if (lane === undefined) continue;
      const pose = vehiclePose(lane, vehicle);
      const kind = vehicleKind(vehicle.kindId);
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
      const drawn: DrawnVehicle = {
        x: pose.x,
        z: pose.z,
        facing: pose.facing,
        kindId: vehicle.kindId,
        colour: vehicle.colour,
        spin,
        steer: eased,
      };
      const design = DESIGN_OF.get(vehicle.kindId);
      if (design === undefined) old.push(drawn);
      else list.push(asCar(drawn, design));
      if (vehicle.speedMps > 0.4) going += 1;
      if (vehicle.speedMps < 0.2) waiting += 1;
      movedM.current += vehicle.speedMps * delta;
    }
    const onRoad = state.current.vehicles.length;
    const driven = drivenRef?.current ?? null;
    if (driven !== null) {
      const design = DESIGN_OF.get(driven.kindId);
      if (design === undefined) old.push(driven);
      else list.push(asCar(driven, design));
    }
    for (const car of designedParked) list.push(car);

    field.update(camera.position, list, pool.ready);
    pool.update(field.near);
    writeFleet(fleetMeshes.current, old, 0, roadCap, viewerRef?.current);
    setFleetCounts(fleetMeshes.current, legacyCapacity, legacyCapacity);

    if (DEBUG) {
      window.__designedTraffic = {
        designed: list.length,
        near: field.near.length,
        older: old.length,
        fieldDrawCalls: field.drawCalls(),
      };
    }
    if (onSample === undefined) return;
    sampled.current += delta;
    if (sampled.current < 0.5) return;
    sampled.current = 0;
    onSample({ moving: going, waiting, onRoad, movedM: Math.round(movedM.current) });
  });

  return (
    <>
      <primitive object={field.group} />
      <primitive object={pool.group} />
      <FleetParts capacity={legacyCapacity} handle={fleetMeshes} />
    </>
  );
}
