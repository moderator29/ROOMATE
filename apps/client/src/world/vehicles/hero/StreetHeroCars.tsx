/**
 * The hero car in normal play: every owned hatchback on the street is this
 * car, at the kerb or under the player.
 *
 * It decides nothing. Where a car is comes from the kerb row and from
 * `DriveSeat` (the sim's drive); this only draws it, and gives the drawing
 * what a real car does that the sim does not need: the driver's door swings
 * open and shut as he gets in or out, the wheels turn and steer, the body
 * squats as it pulls away and leans into a corner, the brake lamps light.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { HERO_CAR, vehicleKind, type HeroDoor } from '@roomate/content';
import type { DrawnVehicle } from '../../vehicle/drawn.ts';
import { playSound } from '../../../audio/bus.ts';
import { CarBelt } from './CarBelt.tsx';
import { HeroCar } from './HeroCar.tsx';
import { PARKED, type HeroCarState } from './heroCar.ts';

/** How open the driver's door is, `seconds` into getting in or out: open, then shut. */
export function doorSwing(seconds: number): number {
  const t = seconds / HERO_CAR.street.doorSeconds;
  if (t <= 0 || t >= 1) return 0;
  return Math.sin(Math.PI * t);
}

function withDriverDoor(state: HeroCarState, open: number): HeroCarState {
  const doors: Record<HeroDoor, number> = { ...state.doors };
  doors[HERO_CAR.seats.driver.door] = open;
  return { ...state, doors };
}

/** A hero car at the kerb. `justLeft`: the player has just got out of it. */
function ParkedHeroCar({
  vehicle,
  justLeft,
}: {
  readonly vehicle: DrawnVehicle;
  readonly justLeft: boolean;
}): React.JSX.Element {
  const state = useRef<HeroCarState>(PARKED);
  /* He got out with the door open (`DriveSeat`): it swings shut behind him. */
  const since = useRef(justLeft ? HERO_CAR.street.doorSeconds / 2 : Number.POSITIVE_INFINITY);
  useFrame((_, delta) => {
    if (!Number.isFinite(since.current)) return;
    since.current += delta;
    state.current = withDriverDoor(PARKED, doorSwing(since.current));
    if (since.current > HERO_CAR.street.doorSeconds) {
      since.current = Number.POSITIVE_INFINITY;
      playSound('carDoor');
    }
  });
  return (
    <group position={[vehicle.x, 0, vehicle.z]} rotation-y={vehicle.facing}>
      <HeroCar livery="private" paint={vehicle.colour} state={state} />
    </group>
  );
}

/** The hero car being driven, posed every frame from `DriveSeat`'s answer. */
function DrivenHeroCar({
  colour,
  drivenRef,
  braking,
}: {
  readonly colour: string;
  readonly drivenRef: { readonly current: DrawnVehicle | null };
  readonly braking: boolean;
}): React.JSX.Element {
  const place = useRef<Group>(null);
  const state = useRef<HeroCarState>(PARKED);
  const since = useRef(0);
  const last = useRef<{ x: number; z: number; speed: number } | null>(null);
  const pitch = useRef(0);
  const roll = useRef(0);
  const brakeRef = useRef(braking);
  brakeRef.current = braking;
  useFrame((_, delta) => {
    const group = place.current;
    const pose = drivenRef.current;
    if (group === null) return;
    group.visible = pose !== null;
    if (pose === null) return;
    since.current += delta;
    group.position.set(pose.x, 0, pose.z);
    group.rotation.y = pose.facing;

    const was = last.current;
    const moved = was === null ? 0 : Math.hypot(pose.x - was.x, pose.z - was.z);
    const speed = delta > 0 ? moved / delta : 0;
    const accel = was === null || delta <= 0 ? 0 : (speed - was.speed) / delta;
    last.current = { x: pose.x, z: pose.z, speed };
    const steer = pose.steer ?? 0;
    /* Squat under power, dip on the brake, lean out of a corner: eased, small. */
    const ease = Math.min(1, delta * 6);
    pitch.current += (Math.max(-0.03, Math.min(0.03, -accel * 0.006)) - pitch.current) * ease;
    roll.current +=
      (Math.max(-0.035, Math.min(0.035, -steer * speed * 0.012)) - roll.current) * ease;

    const rolledM = (pose.spin ?? 0) * vehicleKind(pose.kindId).wheelRadius;
    const hero = pose.hero;
    state.current = withDriverDoor(
      {
        ...PARKED,
        steer,
        rolledM,
        pitch: pitch.current,
        roll: roll.current,
        /* The pedal, or the stick pulled back: the drive says which lamps are lit. */
        braking: brakeRef.current || (pose.lamps?.tail ?? 0) >= 1,
        dash: hero?.dash ?? 1,
      },
      hero?.door ?? doorSwing(since.current),
    );
    const belt = hero?.belted ?? false;
    if (belt !== belted) setBelted(belt);
  });
  const [belted, setBelted] = useState(false);
  return (
    <group ref={place}>
      <HeroCar livery="private" paint={colour} state={state}>
        {belted ? <CarBelt seat="driver" /> : null}
      </HeroCar>
    </group>
  );
}

export interface StreetHeroCarsProps {
  /** Owned hero-kind cars standing at the kerb. */
  readonly parked: readonly DrawnVehicle[];
  /** The colour of the hero car being driven, or null when none is. */
  readonly driving: string | null;
  readonly drivenRef: { readonly current: DrawnVehicle | null };
  readonly braking: boolean;
}

export function StreetHeroCars({
  parked,
  driving,
  drivenRef,
  braking,
}: StreetHeroCarsProps): React.JSX.Element {
  /* Where the last drive ended, so the car left there opens its door. */
  const leftAt = useRef<{ x: number; z: number } | null>(null);
  useFrame(() => {
    const pose = drivenRef.current;
    if (pose !== null) leftAt.current = { x: pose.x, z: pose.z };
  });
  const wasDriving = useRef(driving !== null);
  const justLeft = useMemo(() => {
    const ended = wasDriving.current && driving === null;
    const at = leftAt.current;
    return parked.map(
      (vehicle) => ended && at !== null && Math.hypot(vehicle.x - at.x, vehicle.z - at.z) < 0.75,
    );
  }, [parked, driving]);
  useEffect(() => {
    wasDriving.current = driving !== null;
  }, [driving]);

  return (
    <group name="street-hero-cars">
      {parked.map((vehicle, index) => (
        <ParkedHeroCar
          key={`${String(vehicle.x)}:${String(vehicle.z)}`}
          vehicle={vehicle}
          justLeft={justLeft[index] ?? false}
        />
      ))}
      {driving === null ? null : (
        <DrivenHeroCar colour={driving} drivenRef={drivenRef} braking={braking} />
      )}
    </group>
  );
}
