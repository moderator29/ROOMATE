/**
 * The hero car on the film's clock (`world/vehicles/hero/HeroCar.tsx`, Lane
 * D's car, the game's own): where it is, its doors and its motion are
 * plain functions of the film second, and the crew ride in its frame, so a
 * raccoon in a seat rides every bump. A set gives the car's road pose and
 * its doors; the crew are an `Actors` cast laid out in the car's frame.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3, type Group, type Object3D } from 'three';
import type { HeroDoor } from '@roomate/content';
import { HeroCar } from '../../world/vehicles/hero/HeroCar.tsx';
import { PARKED, type HeroCarRig, type HeroCarState } from '../../world/vehicles/hero/heroCar.ts';
import { STEERING_MOUNT, STEERING_RIM_M } from '../../world/vehicles/hero/cabin.ts';
import type { PassengerPose } from '../../world/vehicles/hero/ride.ts';
import type { Motion } from '../../scene/motion.ts';
import { wristsOnWheel } from '../../scene/wheelPaws.ts';
import { filmSeconds } from '../clock.ts';

/** The car on the road at a moment: world metres, heading (0 is +z), metres rolled. */
export interface CarPose {
  readonly x: number;
  readonly z: number;
  readonly heading: number;
  readonly rolled: number;
  /** Body pitch, radians (nose up is negative), and a small bounce, metres. */
  readonly pitch?: number;
  readonly bounce?: number;
  readonly steer?: number;
  /** The dials: 0 dark, 1 lit, more while they sweep at the key (`HeroCarState.dash`). */
  readonly dash?: number;
}

/** The crew's own car: a warm coral that reads against snow and grey stone. */
const PAINT = '#c9603f';

interface FilmCarProps {
  readonly pose: (t: number) => CarPose;
  readonly doors: (t: number) => Readonly<Record<HeroDoor, number>>;
  readonly rigRef: { current: HeroCarRig | null };
  readonly children?: React.ReactNode;
}

export function FilmCar({ pose, doors, rigRef, children }: FilmCarProps): React.JSX.Element {
  const group = useRef<Group>(null);
  const state = useRef<HeroCarState>(PARKED);
  useFrame(() => {
    const t = filmSeconds();
    const p = pose(t);
    const g = group.current;
    if (g !== null) {
      g.position.set(p.x, 0, p.z);
      g.rotation.y = p.heading;
    }
    state.current = {
      ...PARKED,
      doors: doors(t),
      rolledM: p.rolled,
      pitch: p.pitch ?? 0,
      bounce: p.bounce ?? 0,
      steer: p.steer ?? 0,
      dash: p.dash ?? 0,
    };
  }, -4);
  return (
    <group ref={group}>
      <HeroCar livery="private" paint={PAINT} state={state} rigRef={rigRef}>
        {children}
      </HeroCar>
    </group>
  );
}

/** The car's sprung body, as a `ShotCamera` anchor: car lenses ride its bumps. */
export function useCarAnchor(rigRef: { readonly current: HeroCarRig | null }): {
  readonly current: Object3D | null;
} {
  return useMemo(
    () => ({
      get current(): Object3D | null {
        return rigRef.current?.sprung ?? null;
      },
    }),
    [rigRef],
  );
}

/** A smooth 0 to 1 door swing between two moments. */
export function swing(t: number, open: number, shut: number, seconds = 0.8): number {
  const a = Math.min(1, Math.max(0, (t - open) / seconds));
  const b = Math.min(1, Math.max(0, (t - shut) / seconds));
  const ease = (u: number): number => u * u * (3 - 2 * u);
  return ease(a) * (1 - ease(b));
}

/** Puts a raccoon where the game's own trip has him (`tripAt`): walking up, climbing in, sat, belting. */
export function ridePose(m: Motion, p: PassengerPose): void {
  m.x = p.x;
  m.z = p.z;
  m.facing = p.facing;
  m.speed = p.speed;
  m.action = null;
  m.rest = p.rest;
  m.clip = p.clip;
  m.expression = p.expression;
}

/** A driver's small corrections: the wheel never sits dead still under his paws. */
export function wheelSway(t: number): number {
  return 0.12 * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1);
}

/**
 * The column drawn out to a short driver, and his seat run up to it, metres:
 * the Boss's arm is 0.23 m from shoulder to wrist, and a wheel he cannot
 * reach is a wheel he does not hold.
 */
const COLUMN_OUT = { y: -0.11, z: -0.19 } as const;
const SEAT_UP_M = 0.19;

/** Sits a driver up to the wheel and closes both his paws round it, where it is this frame. */
export function holdWheel(rig: HeroCarRig | null, driver: Motion, seatUpM = SEAT_UP_M): void {
  if (rig === null) return;
  const { rest } = driver;
  if (rest) {
    const { origin } = rest;
    driver.rest = { ...rest, origin: { ...origin, z: origin.z + seatUpM } };
  }
  const [, y, z] = STEERING_MOUNT.at;
  rig.steering.parent?.position.set(STEERING_MOUNT.at[0], y + COLUMN_OUT.y, z + COLUMN_OUT.z);
  const wrists = driver.grip ?? ([new Vector3(), new Vector3()] as const);
  wristsOnWheel(rig.steering, STEERING_RIM_M, wrists);
  driver.grip = wrists;
  driver.wheel = rig.steering;
}
