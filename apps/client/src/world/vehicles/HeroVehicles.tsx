/**
 * The player's own vehicles on the street, drawn as models.
 *
 * The instanced fleet (`world/vehicle/VehicleFleet`) is the right cost for a
 * street of traffic and the wrong look for the one vehicle a player paid
 * for and is standing beside. So an owned vehicle whose kind has a model in
 * the collection is drawn here instead, from the same pose the fleet would
 * have been given: `parked` for the ones at the kerb, `drivenRef` for the
 * one under the player. Nothing here decides where a vehicle is.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  COLLECTION_DRAW,
  HERO_CAR,
  PALETTE,
  VEHICLE_MODELS,
  collectionModelForKind,
  collectionPaintFor,
  vehicleKind,
  type CollectionModel,
  type VehicleKindId,
} from '@roomate/content';
import { footprintBounds, topSpeedOf } from '@roomate/sim';
import { createGradientEnvironment } from '../../scene/lighting/gradientEnvironment.ts';
import { hasRoof, insideTheCar } from '../../scene/camera/driveLens.ts';
import type { DrawnVehicle } from '../vehicle/drawn.ts';
import { NIGHT_STREET_SKY } from '../vehicle/VehicleFleet.tsx';
import { disposeVehicle, setVehicleEnvironment, type BuiltVehicle } from './build/tree.ts';
import { buildVehicle, leanFor, poseVehicle } from './vehicle.ts';
import { RiderSeat } from './hero/RiderSeat.tsx';
import { StreetHeroCars } from './hero/StreetHeroCars.tsx';
import {
  reportStill,
  reportVehicles,
  useVehicleSource,
  vehicleBox,
} from '../presence/vehicleFootprints.ts';

/**
 * Whether an owned vehicle is drawn here. A kind the street fleet draws as a
 * real modelled car (`VEHICLE_MODELS`) stays in the fleet: since the
 * realism sweep that car is the truer look than the code-built collection
 * body. Two-wheelers keep their collection models.
 */
function drawnHere(kindId: VehicleKindId): boolean {
  if (kindId === HERO_CAR.street.kind) return true;
  return collectionModelForKind(kindId) !== undefined && VEHICLE_MODELS[kindId] === undefined;
}

/** Owned vehicles, split into the ones drawn as models and the rest. */
export function splitOwned(mine: readonly DrawnVehicle[]): {
  readonly models: readonly DrawnVehicle[];
  readonly fleet: readonly DrawnVehicle[];
} {
  const models: DrawnVehicle[] = [];
  const fleet: DrawnVehicle[] = [];
  for (const vehicle of mine) {
    if (!drawnHere(vehicle.kindId)) fleet.push(vehicle);
    else models.push(vehicle);
  }
  return { models, fleet };
}

/**
 * The driven vehicle, as the fleet should see it: nothing, when a model is
 * drawing it. Otherwise the fleet would draw its own box inside the model.
 */
export function fleetOnly(drivenRef: { readonly current: DrawnVehicle | null }): {
  readonly current: DrawnVehicle | null;
} {
  return {
    get current(): DrawnVehicle | null {
      const driven = drivenRef.current;
      if (driven === null) return null;
      return drawnHere(driven.kindId) || insideTheCar() ? null : driven;
    },
  };
}

function built(model: CollectionModel, kindId: VehicleKindId, colour: string): BuiltVehicle {
  const paint = collectionPaintFor(model, vehicleKind(kindId).colours, colour);
  return buildVehicle(model.id, { tier: 'near', paint: paint.colour });
}

/** The metres a fleet spin stands for, at the kind's own wheel radius. */
function rolledOf(vehicle: DrawnVehicle): number {
  return (vehicle.spin ?? 0) * vehicleKind(vehicle.kindId).wheelRadius;
}

export interface HeroVehiclesProps {
  /** The player's parked vehicles that have a model. */
  readonly parked: readonly DrawnVehicle[];
  /** The kind and colour of the one being driven, or null on foot. */
  readonly riding: { readonly kindId: VehicleKindId; readonly colour: string } | null;
  /** Its pose, written every frame by `DriveSeat`. */
  readonly drivenRef: { readonly current: DrawnVehicle | null };
  /** Which street their paint reflects (`paintSkyAt`). */
  readonly sky: 'day' | 'night';
}

export function HeroVehicles({
  parked,
  riding,
  drivenRef,
  sky,
}: HeroVehiclesProps): React.JSX.Element {
  const gl = useThree((state) => state.gl);

  /* Paint and glass need a sky to carry. The street has no environment of
     its own, so the vehicles are given a plain one, by day or by night. */
  useEffect(() => {
    setVehicleEnvironment(
      createGradientEnvironment(
        gl,
        sky === 'night'
          ? NIGHT_STREET_SKY
          : {
              key: 'vehicles-street',
              width: 64,
              height: 32,
              top: '#9fc4e8',
              horizon: '#f3efe6',
              bottom: PALETTE.floorPale,
              lobe: { colour: '#fff6e0', direction: [0.4, 0.8, 0.45], tightness: 24, gain: 2.2 },
            },
      ),
      1,
    );
  }, [gl, sky]);

  /* The player's own cars at the kerb are solid to walk into, like the road's. */
  const footprintSource = useVehicleSource('owned');
  useEffect(() => {
    reportVehicles(
      footprintSource,
      parked.map((vehicle) => {
        const kind = vehicleKind(vehicle.kindId);
        return footprintBounds(vehicle.x, vehicle.z, vehicle.facing, kind.length, kind.width);
      }),
    );
    reportStill(footprintSource, parked.map(vehicleBox));
  }, [parked, footprintSource]);

  const standing = useMemo(
    () =>
      parked.flatMap((vehicle) => {
        if (vehicle.kindId === HERO_CAR.street.kind) return [];
        const model = collectionModelForKind(vehicle.kindId);
        if (model === undefined) return [];
        const made = built(model, vehicle.kindId, vehicle.colour);
        made.root.position.set(vehicle.x, 0, vehicle.z);
        made.root.rotation.y = vehicle.facing;
        poseVehicle(made, {
          rolledM: rolledOf(vehicle),
          steer: vehicle.steer ?? 0,
          lean: 0,
          parked: true,
          braking: false,
        });
        return [made];
      }),
    [parked],
  );
  useEffect(
    () => () => {
      for (const made of standing) disposeVehicle(made);
    },
    [standing],
  );

  const ridingKind = riding?.kindId;
  const ridingColour = riding?.colour;
  const driven = useMemo(() => {
    if (ridingKind === undefined || ridingColour === undefined) return null;
    if (!drawnHere(ridingKind) || ridingKind === HERO_CAR.street.kind) return null;
    const model = collectionModelForKind(ridingKind);
    return model === undefined ? null : built(model, ridingKind, ridingColour);
  }, [ridingKind, ridingColour]);
  useEffect(
    () => () => {
      if (driven !== null) disposeVehicle(driven);
    },
    [driven],
  );

  const last = useRef<{ x: number; z: number } | null>(null);
  const lean = useRef(0);
  useFrame((_, delta) => {
    if (driven === null) return;
    const pose = drivenRef.current;
    /* From its seat it is the shared cabin that is drawn, or the bars (`RiderSeat`), and not this over them. */
    driven.root.visible = pose !== null && !insideTheCar();
    if (pose === null) return;
    const was = last.current;
    const moved = was === null ? 0 : Math.hypot(pose.x - was.x, pose.z - was.z);
    last.current = { x: pose.x, z: pose.z };
    const speed = delta > 0 ? moved / delta : 0;
    /* The fleet's steer is left-positive; the model's pose is left-negative. */
    const steer = -(pose.steer ?? 0);
    const wanted = leanFor(steer, speed, topSpeedOf(vehicleKind(pose.kindId)));
    lean.current += (wanted - lean.current) * Math.min(1, delta * COLLECTION_DRAW.leanEase);
    driven.root.position.set(pose.x, 0, pose.z);
    driven.root.rotation.y = pose.facing;
    poseVehicle(driven, {
      rolledM: rolledOf(pose),
      steer,
      lean: lean.current,
      parked: false,
      braking: pose.lamps?.tail === 1,
    });
  });

  const heroParked = useMemo(
    () => parked.filter((vehicle) => vehicle.kindId === HERO_CAR.street.kind),
    [parked],
  );
  const roofed = riding !== null && hasRoof(riding.kindId) ? riding : null;

  return (
    <group name="hero-vehicles">
      <StreetHeroCars
        parked={heroParked}
        driving={roofed?.colour ?? null}
        shared={roofed !== null && roofed.kindId !== HERO_CAR.street.kind}
        drivenRef={drivenRef}
      />
      {riding === null || roofed !== null ? null : (
        <RiderSeat kindId={riding.kindId} colour={riding.colour} drivenRef={drivenRef} />
      )}
      {standing.map((made, index) => (
        <primitive key={`${made.model.id}-${String(index)}`} object={made.root} />
      ))}
      {driven === null ? null : <primitive object={driven.root} />}
    </group>
  );
}
