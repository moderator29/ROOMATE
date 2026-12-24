/**
 * Driving from the driver's own seat (`DRIVER_EYE`).
 *
 * The lens stands where the driver's eyes are and rides the car's place and
 * heading, not its bounce: the dash dips and leans a little in front of him
 * while the street stays level. It lies over whatever the rig worked out this
 * frame, as the lens behind his eyes on foot does (`eyeLens.ts`), so getting
 * in, getting out and changing the view are each one move.
 */

import {
  DRIVER_EYE,
  HERO_CAR,
  RIDER_SEAT,
  vehicleKind,
  type DriveView,
  type VehicleKindId,
} from '@roomate/content';
import { seatHeight } from '@roomate/sim';
import { useProfile } from '../../state/profile.ts';
import { useDriving, type DriveStage } from '../../state/driving.ts';
import type { DrawnVehicle } from '../../world/vehicle/drawn.ts';

const RAD = Math.PI / 180;

/** Whether a kind is driven from under a roof, with a dash and a wheel, and not from a saddle over bars. */
export function hasRoof(kindId: VehicleKindId): boolean {
  return vehicleKind(kindId).wheels > 2;
}

/** How much higher than the hero car's a kind's driver sits, in metres: a van looks down on a hatchback. */
export function cabinLift(kindId: VehicleKindId): number {
  const own = seatHeight(vehicleKind(HERO_CAR.street.kind));
  return Math.max(0, seatHeight(vehicleKind(kindId)) - own);
}

/** His eyes on this kind, metres from its middle: ahead +Z, its left +X, the road at nought. */
export function eyeOf(kindId: VehicleKindId): readonly [number, number, number] {
  if (!hasRoof(kindId)) {
    const { overSeatM, aheadM } = RIDER_SEAT.eye;
    return [0, seatHeight(vehicleKind(kindId)) + overSeatM, aheadM];
  }
  const [x, y, z] = DRIVER_EYE.at;
  return [x * HERO_CAR.fit, y * HERO_CAR.fit + cabinLift(kindId), z * HERO_CAR.fit];
}

/** Seconds after he starts getting on or in that the lens sets off from behind. */
export function setsOffAfter(kindId: VehicleKindId): number {
  return hasRoof(kindId) ? DRIVER_EYE.inAfterS : RIDER_SEAT.inAfterS;
}

/** The drive as the lens and the cabin read it. Written by `DriveSeat`, one frame, one writer. */
export const atWheel: {
  car: DrawnVehicle | null;
  stage: DriveStage;
  /** Seconds since he opened the door to get in. */
  seated: number;
  /** Whether the shared cabin is there to look out of. */
  cabin: boolean;
  /** How far into the seat the picture is, 0 to 1. Written by the lens. */
  share: number;
  /** How far back the wheel has come to him, metres. */
  wheelBack: number;
  /** How dark it is out, 0 to 1. */
  night: number;
} = { car: null, stage: 'in', seated: 0, cabin: false, share: 0, wheelBack: 0, night: 0 };

/** Whether the picture is near enough the seat to be drawn as one: his paws, the shared cabin. */
export function insideTheCar(): boolean {
  return atWheel.share >= DRIVER_EYE.cabinFrom;
}

export function driveViewNow(): DriveView {
  return useProfile.getState().settings.driveView;
}

/** Whether he is driving with the driver's-seat view on, for the glass. */
export function useDriverView(): boolean {
  const riding = useDriving((s) => s.riding);
  const seat = useProfile((s) => s.settings.driveView === 'seat');
  return seat && riding !== null;
}

export function toggleDriveView(): void {
  const { settings, setSetting } = useProfile.getState();
  setSetting('driveView', settings.driveView === 'seat' ? 'behind' : 'seat');
}

/** Between the upright phone's number and the sideways one's, for this screen. */
export function byShape(
  aspect: number,
  of: Exclude<keyof typeof DRIVER_EYE.tall, 'shape'>,
): number {
  const { tall, wide } = DRIVER_EYE;
  const t = Math.min(1, Math.max(0, (aspect - tall.shape) / (wide.shape - tall.shape)));
  return tall[of] + (wide[of] - tall[of]) * t;
}

/** The view up and down, in degrees, for this screen. */
export function driverFov(aspect: number): number {
  return byShape(aspect, 'fov');
}

const approach = (ms: number, seconds: number): number => 1 - Math.exp((-seconds * 1000) / ms);
const clamp = (v: number, low: number, high: number): number => Math.min(high, Math.max(low, v));

export interface DriveLensAsk {
  readonly on: boolean;
  readonly car: DrawnVehicle | null;
  /** All the player has turned the view by hand so far, in degrees, and his tilt now. */
  readonly turned: number;
  readonly tilted: number;
  /** Whether his hand is on the glass, or was a moment ago. */
  readonly steering: boolean;
  readonly still: boolean;
  /** The screen's width over its height. */
  readonly aspect: number;
  readonly seconds: number;
}

export class DriveLens {
  x = 0;
  y = 0;
  z = 0;
  /** Where he looks: the compass bearing and degrees below level. */
  heading = 0;
  down: number = DRIVER_EYE.tall.down;
  /** How far in, 0 to 1, eased. */
  share = 0;
  #linear = 0;
  /** How far round he has looked from the road, degrees, and what part of that is the bend. */
  #aside = 0;
  #bend = 0;
  #turned = 0;
  #tilted = 0;
  #handOff = 0;

  step(ask: DriveLensAsk): void {
    const E = DRIVER_EYE;
    const { car } = ask;
    const onBars = car !== null && !hasRoof(car.kindId);
    const rest = byShape(ask.aspect, 'down') + (onBars ? RIDER_SEAT.downMore : 0);
    if (this.#linear === 0) {
      this.#aside = 0;
      this.#bend = 0;
      this.down = rest;
      this.#turned = ask.turned;
      this.#tilted = ask.tilted;
    }
    const most = ask.still ? 1 : (ask.seconds * 1000) / E.blendMs;
    this.#linear = clamp(this.#linear + (ask.on && car !== null ? most : -most), 0, 1);
    this.share = this.#linear * this.#linear * (3 - 2 * this.#linear);
    atWheel.share = this.share;

    if (ask.steering) {
      this.#aside = clamp(this.#aside + ask.turned - this.#turned, -E.lookAside, E.lookAside);
      this.down = clamp(
        this.down + (ask.tilted - this.#tilted) * E.tiltScale,
        -E.lookUp,
        E.lookDown,
      );
      this.#handOff = 0;
    } else this.#handOff += ask.seconds * 1000;
    this.#turned = ask.turned;
    this.#tilted = ask.tilted;

    /* Out of the car, the last place he sat is where the lens leaves from. */
    if (car === null) return;
    const speed = Math.abs(car.speedMps ?? 0);
    if (speed > 0.5 && this.#handOff > E.backAfterMs) {
      const back = approach(E.backMs, ask.seconds);
      this.#aside -= this.#aside * back;
      this.down += (rest - this.down) * back;
    }
    const lock = clamp((car.steer ?? 0) / HERO_CAR.maxSteer, -1, 1);
    const bend = ask.still ? 0 : lock * E.intoBend * Math.min(1, speed / 3);
    this.#bend += (bend - this.#bend) * approach(E.bendMs, ask.seconds);

    const sin = Math.sin(car.facing);
    const cos = Math.cos(car.facing);
    const [x, y, z] = eyeOf(car.kindId);
    this.x = car.x + x * cos + z * sin;
    this.y = y;
    this.z = car.z - x * sin + z * cos;
    this.heading = car.facing / RAD + this.#aside + this.#bend;
  }

  /** A point ahead of his eyes, for the camera to look at. */
  ahead(into: { set: (x: number, y: number, z: number) => unknown }): void {
    const flat = Math.cos(this.down * RAD);
    into.set(
      this.x + Math.sin(this.heading * RAD) * flat,
      this.y - Math.sin(this.down * RAD),
      this.z + Math.cos(this.heading * RAD) * flat,
    );
  }
}
