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

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { DRIVER_EYE, HERO_CAR, vehicleKind, type HeroDoor } from '@roomate/content';
import type { ExitSide } from '@roomate/sim';
import type { DrawnVehicle } from '../../vehicle/drawn.ts';
import { playSound } from '../../../audio/bus.ts';
import { insideHisEyes } from '../../../scene/camera/eyeLens.ts';
import { atWheel, cabinLift, insideTheCar } from '../../../scene/camera/driveLens.ts';
import { useProfile } from '../../../state/profile.ts';
import { CarBelt } from './CarBelt.tsx';
import { DriverPaws } from './DriverPaws.tsx';
import { glowFrom, glowOut } from './cabinGlow.ts';
import { HeroCar } from './HeroCar.tsx';
import { PARKED, type HeroCarRig, type HeroCarState } from './heroCar.ts';
import { useSeatView } from './useSeatView.ts';

/** How open the driver's door is, `seconds` into getting in or out: open, then shut. */
export function doorSwing(seconds: number): number {
  const t = seconds / HERO_CAR.street.doorSeconds;
  if (t <= 0 || t >= 1) return 0;
  return Math.sin(Math.PI * t);
}

/** `far`: he is getting out across the car (`exitSide`). */
function withHisDoor(state: HeroCarState, open: number, far: boolean): HeroCarState {
  const doors: Record<HeroDoor, number> = { ...state.doors };
  doors[HERO_CAR.seats[far ? 'front' : 'driver'].door] = open;
  return { ...state, doors };
}

/** A hero car at the kerb. `justLeft`: the side the player has just got out of it on. */
function ParkedHeroCar({
  vehicle,
  justLeft,
}: {
  readonly vehicle: DrawnVehicle;
  readonly justLeft: ExitSide | null;
}): React.JSX.Element {
  const state = useRef<HeroCarState>(PARKED);
  /* He got out with the door open (`DriveSeat`): it swings shut behind him. */
  const since = useRef(
    justLeft !== null ? HERO_CAR.street.doorSeconds / 2 : Number.POSITIVE_INFINITY,
  );
  useFrame((_, delta) => {
    if (!Number.isFinite(since.current)) return;
    since.current += delta;
    state.current = withHisDoor(PARKED, doorSwing(since.current), justLeft === 'far');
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

const holding = (): boolean => atWheel.stage === 'ready';

/**
 * The hero car being driven, posed every frame from `DriveSeat`'s answer.
 *
 * `shared`: the car outside is the fleet's own, which has no inside. This
 * one is drawn instead of it while the lens is in the seat, in its colour
 * and as high as its driver sits, so nobody drives a view through nothing.
 */
function DrivenHeroCar({
  colour,
  drivenRef,
  shared,
}: {
  readonly colour: string;
  readonly drivenRef: { readonly current: DrawnVehicle | null };
  readonly shared: boolean;
}): React.JSX.Element {
  const place = useRef<Group>(null);
  const rig = useRef<HeroCarRig | null>(null);
  const state = useRef<HeroCarState>(PARKED);
  const since = useRef(0);
  const last = useRef<{ x: number; z: number; speed: number } | null>(null);
  const pitch = useRef(0);
  const roll = useRef(0);
  useSeatView(rig, insideTheCar);
  const who = useProfile((s) => s.characterId);
  const still = useProfile((s) => s.settings.reducedMotion);
  useEffect(
    () => () => {
      atWheel.cabin = false;
      glowOut();
    },
    [],
  );
  useFrame((_, delta) => {
    const group = place.current;
    const pose = drivenRef.current;
    if (group === null) return;
    atWheel.cabin = rig.current !== null;
    if (rig.current !== null) rig.current.steering.position.z = -atWheel.wheelBack;
    group.visible = pose !== null && (!shared || insideTheCar());
    if (pose === null) return;
    since.current += delta;
    group.position.set(pose.x, shared ? cabinLift(pose.kindId) : 0, pose.z);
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

    /* From the seat most of it is taken out: the dash stirs, the street does not. */
    const sway = 1 - atWheel.share * (1 - (still ? 0 : DRIVER_EYE.bodySway));
    const rolledM = (pose.spin ?? 0) * vehicleKind(pose.kindId).wheelRadius;
    const hero = pose.hero;
    state.current = withHisDoor(
      {
        ...PARKED,
        steer,
        rolledM,
        pitch: pitch.current * sway,
        roll: roll.current * sway,
        headlamps: pose.lamps?.head ?? 0,
        braking: pose.lamps?.tail === 1,
        dash: hero?.dash ?? 1,
        speedMps: pose.speedMps ?? 0,
        gear: pose.gear ?? 'P',
      },
      hero?.door ?? doorSwing(since.current),
      hero?.far ?? false,
    );
    /* His lamps are lit by the hour, and the cabin with them. */
    const { dash, headlamps } = state.current;
    if (rig.current !== null) glowFrom(rig.current.cluster.face, Math.min(1, dash) * headlamps);
    const belt = hero?.belted ?? false;
    if (belt !== belted) setBelted(belt);
  });
  const [belted, setBelted] = useState(false);
  return (
    <group ref={place}>
      <HeroCar livery="private" paint={colour} state={state} rigRef={rig}>
        {belted ? <CarBelt seat="driver" /> : null}
        <Suspense fallback={null}>
          <DriverPaws characterId={who} state={state} shown={insideHisEyes} holding={holding} />
        </Suspense>
      </HeroCar>
    </group>
  );
}

export interface StreetHeroCarsProps {
  /** Owned hero-kind cars standing at the kerb. */
  readonly parked: readonly DrawnVehicle[];
  /** The colour of the car being driven, or null when none is. */
  readonly driving: string | null;
  /** Whether it is another car outside, and only this one's cabin is wanted (`DrivenHeroCar`). */
  readonly shared: boolean;
  readonly drivenRef: { readonly current: DrawnVehicle | null };
}

export function StreetHeroCars({
  parked,
  driving,
  shared,
  drivenRef,
}: StreetHeroCarsProps): React.JSX.Element {
  /* Where the last drive ended, so the car left there opens its door. */
  const leftAt = useRef<{ x: number; z: number; side: ExitSide } | null>(null);
  useFrame(() => {
    const pose = drivenRef.current;
    if (pose === null) return;
    leftAt.current = { x: pose.x, z: pose.z, side: pose.hero?.far === true ? 'far' : 'driver' };
  });
  const wasDriving = useRef(driving !== null);
  const justLeft = useMemo(() => {
    const ended = wasDriving.current && driving === null;
    const at = leftAt.current;
    return parked.map((vehicle) =>
      ended && at !== null && Math.hypot(vehicle.x - at.x, vehicle.z - at.z) < 0.75
        ? at.side
        : null,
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
          justLeft={justLeft[index] ?? null}
        />
      ))}
      {driving === null ? null : (
        <DrivenHeroCar colour={driving} drivenRef={drivenRef} shared={shared} />
      )}
    </group>
  );
}
