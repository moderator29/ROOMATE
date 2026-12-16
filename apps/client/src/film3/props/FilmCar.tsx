/**
 * The hero car on the film's clock (`world/vehicles/hero/HeroCar.tsx`, Lane
 * D's car, the game's own): where it is, its doors and its motion are
 * plain functions of the film second, and the crew ride in its frame, so a
 * raccoon in a seat rides every bump. A set gives the car's road pose and
 * its doors; the crew are an `Actors` cast laid out in the car's frame.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group, Object3D } from 'three';
import type { HeroDoor, HeroSeat } from '@roomate/content';
import { HeroCar } from '../../world/vehicles/hero/HeroCar.tsx';
import { PARKED, type HeroCarRig, type HeroCarState } from '../../world/vehicles/hero/heroCar.ts';
import { seatRest, waitSpot } from '../../world/vehicles/hero/ride.ts';
import type { Motion } from '../../scene/motion.ts';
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

/** Seats a raccoon in the car: eased onto the seat by the rig, as in the game. */
export function seatIn(m: Motion, seat: HeroSeat, driving: boolean): void {
  const w = waitSpot(seat);
  m.x = w.x;
  m.z = w.z;
  m.facing = 0;
  m.speed = 0;
  m.action = 'sit';
  m.rest = seatRest(seat);
  m.clip = seat === 'driver' && driving ? 'drive' : 'seated';
}

/** Stands a raccoon at his door, waiting to get in, facing `facing` (car frame). */
export function waitAt(m: Motion, seat: HeroSeat, facing?: number): void {
  const w = waitSpot(seat);
  m.x = w.x;
  m.z = w.z;
  m.facing = facing ?? w.facing;
  m.speed = 0;
  m.action = null;
  m.rest = null;
}

/** A smooth 0 to 1 door swing between two moments. */
export function swing(t: number, open: number, shut: number, seconds = 0.8): number {
  const a = Math.min(1, Math.max(0, (t - open) / seconds));
  const b = Math.min(1, Math.max(0, (t - shut) / seconds));
  const ease = (u: number): number => u * u * (3 - 2 * u);
  return ease(a) * (1 - ease(b));
}
