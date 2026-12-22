/**
 * Driving one yourself.
 *
 * The founder's third item: approach, enter, sit in the right place, drive,
 * steer, brake, reverse, park, get out. This is every rule of that, and it
 * is pure — metres and seconds in, metres and seconds out, no three.js, no
 * clock of its own, no randomness. The client reads the pose and draws it,
 * and the same inputs give the same drive on every device.
 *
 * It is not a physics model and is not meant to be. `docs/FEEL.md` asks for
 * a raccoon that is quick to get going and stops short and smooth; a car is
 * that promise with more mass and a turning circle. So: one acceleration,
 * one brake, a coast, and steering that goes slack with speed because a car
 * that turns as hard at fifty as it does in a parking space reads as ice.
 *
 * Tuning is `DRIVING` in `packages/content`, and each kind's own pull, brake
 * and turn is `VEHICLE_HANDLING`. Nothing here is a typed-in number.
 */

import { DRIVING, handlingOf, type VehicleKind } from '@roomate/content';
import { isWalkable, type Obstacles } from '../world/collision.js';

/** Where a vehicle is and what it is doing. Metres, radians, seconds. */
export interface DriveState {
  readonly x: number;
  readonly z: number;
  /** Radians about Y. The way the nose points. */
  readonly facing: number;
  /** Metres a second. Negative is reverse. */
  readonly speedMps: number;
  /** How far the front wheels are over, -1 to 1. A picture and a rule. */
  readonly steer: number;
  /** Metres covered since the drive started, for the wheels' own spin. */
  readonly coveredM: number;
}

/** What the player is asking for. The client fills this from the stick. */
export interface DriveInput {
  /** -1 to 1. Forward, nothing, or reverse. */
  readonly throttle: number;
  /** -1 to 1. Left and right. */
  readonly steer: number;
  /** True while the brake is held. Beats the throttle. */
  readonly brake: boolean;
}

export const STOPPED: DriveInput = { throttle: 0, steer: 0, brake: false };

/** A vehicle standing still where it was left. */
export function parkedAt(x: number, z: number, facing: number): DriveState {
  return { x, z, facing, speedMps: 0, steer: 0, coveredM: 0 };
}

const KPH_TO_MPS = 1 / 3.6;

/** The fastest this kind goes, in metres a second. */
export function topSpeedOf(kind: VehicleKind): number {
  return kind.topSpeedKph * KPH_TO_MPS;
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

/** The fastest it is let go with the wheel this far over: its top speed, or a corner's pace. */
export function paceInCorner(kind: VehicleKind, steer: number): number {
  const { fromSteer, fullSteer, mps } = DRIVING.corner;
  const top = topSpeedOf(kind);
  const over = clamp((Math.abs(steer) - fromSteer) / (fullSteer - fromSteer), 0, 1);
  return top + (Math.min(top, mps) - top) * over;
}

/**
 * One step of a drive.
 *
 * `seconds` is the frame's own elapsed time, clamped by the caller the way
 * every other stepper in this package expects: a tab that was hidden for a
 * minute must not teleport a car down the street.
 */
export function stepDrive(
  state: DriveState,
  input: DriveInput,
  kind: VehicleKind,
  seconds: number,
): DriveState {
  if (seconds <= 0) return state;
  const top = topSpeedOf(kind);
  const floor = -top * DRIVING.reverseShare;
  /* This kind's own pull, brake and turn (`VEHICLE_HANDLING`). */
  const handling = handlingOf(kind.id);

  /* The throttle, the brake, or neither — in that order, because a brake
     that the throttle could cancel is not a brake. */
  let speed = state.speedMps;
  if (input.brake) {
    const drop = handling.brakeMps2 * seconds;
    speed = speed > 0 ? Math.max(0, speed - drop) : Math.min(0, speed + drop);
  } else if (input.throttle !== 0) {
    /* Asking for the other way while it still rolls is the brake first: a
       car going forward does not float to a stop because the stick came
       back, it stops as hard as the pedal would. */
    const asked = clamp(input.throttle, -1, 1);
    if (speed !== 0 && Math.sign(asked) !== Math.sign(speed)) {
      const drop = handling.brakeMps2 * Math.abs(asked) * seconds;
      speed = speed > 0 ? Math.max(0, speed - drop) : Math.min(0, speed + drop);
    } else {
      const pace = asked > 0 ? paceInCorner(kind, input.steer) : top;
      speed =
        speed > pace
          ? Math.max(pace, speed - DRIVING.corner.easeMps2 * seconds)
          : Math.min(asked > 0 ? pace : top, speed + asked * handling.accelMps2 * seconds);
    }
  } else {
    const drop = DRIVING.coastMps2 * seconds;
    speed = speed > 0 ? Math.max(0, speed - drop) : Math.min(0, speed + drop);
  }
  speed = clamp(speed, floor, top);
  if (Math.abs(speed) < DRIVING.stoppedMps && input.throttle === 0) speed = 0;

  /*
   * The wheels come over at their own rate rather than snapping to the
   * stick: a steer that is instant looks like the car sliding sideways,
   * and the front wheels are drawn from this number.
   */
  const want = clamp(input.steer, -1, 1);
  const rate = DRIVING.steerRateRadPerS * seconds;
  const steer =
    Math.abs(want - state.steer) <= rate
      ? want
      : state.steer + Math.sign(want - state.steer) * rate;

  /*
   * How much of that becomes a turn. Proportional to speed, so a standing
   * car does not pivot on the spot, and slacker the faster it goes. In
   * reverse the car turns the other way about, which is what makes backing
   * into a space feel like backing into a space.
   */
  const fast = Math.min(1, Math.abs(speed) / Math.max(top, 0.001));
  const bite = 1 - (1 - DRIVING.steerAtSpeed) * fast;
  const most = DRIVING.corner.yawMostRadPerS;
  const turn = clamp(steer * handling.turnPerSteer * bite * speed, -most, most) * seconds;
  const facing = state.facing + turn;

  const step = speed * seconds;
  return {
    x: state.x + Math.sin(facing) * step,
    z: state.z + Math.cos(facing) * step,
    facing,
    speedMps: speed,
    steer,
    coveredM: state.coveredM + Math.abs(step),
  };
}

/** Whether a vehicle is stopped enough to be got out of. */
export function isParked(state: DriveState): boolean {
  return Math.abs(state.speedMps) < DRIVING.stoppedMps;
}

export interface Spot {
  readonly x: number;
  readonly z: number;
}

/**
 * Where the driver's door is, in world metres.
 *
 * Out from the middle on the driver's side and a little forward of it, so
 * walking up to a car and getting in happens at a door rather than at the
 * boot.
 */
export function doorSpot(state: DriveState, kind: VehicleKind): Spot {
  const along = { x: Math.sin(state.facing), z: Math.cos(state.facing) };
  const across = { x: along.z, z: -along.x };
  const forward = kind.length * DRIVING.doorAlongFrac;
  const out = kind.width / 2 + DRIVING.doorAcrossM;
  return {
    x: state.x + along.x * forward + across.x * out,
    z: state.z + along.z * forward + across.z * out,
  };
}

/**
 * Where the driver sits, in world metres.
 *
 * Inside the cabin, on the driver's side, so a raccoon in the seat is
 * behind the glass rather than riding the roof. A two-wheeler has no
 * cabin, so the rider sits on the middle line.
 */
export function seatSpot(state: DriveState, kind: VehicleKind): Spot {
  const along = { x: Math.sin(state.facing), z: Math.cos(state.facing) };
  const across = { x: along.z, z: -along.x };
  const back = kind.length * DRIVING.seatAlongFrac;
  const side = kind.wheels === 2 ? 0 : kind.width * DRIVING.seatAcrossFrac;
  return {
    x: state.x - along.x * back + across.x * side,
    z: state.z - along.z * back + across.z * side,
  };
}

/** How high the driver's eyes sit above the road, for the seat and camera. */
export function seatHeight(kind: VehicleKind): number {
  return kind.wheelRadius + kind.height * 0.6;
}

/** Whether a raccoon standing here can get in. */
export function canEnter(state: DriveState, kind: VehicleKind, at: Spot): boolean {
  if (!isParked(state)) return false;
  const door = doorSpot(state, kind);
  return Math.hypot(door.x - at.x, door.z - at.z) <= DRIVING.enterReachM;
}

/** Where a raccoon is put down when they get out: beside the door. */
export function exitSpot(state: DriveState, kind: VehicleKind): Spot {
  return doorSpot(state, kind);
}

/**
 * The nose and the tail of a vehicle, in world metres.
 *
 * The two points a car meets a wall with. The middle is no use on its own:
 * a car half a length into a building has its centre out in the road.
 */
export function endsOf(state: DriveState, kind: VehicleKind): readonly [Spot, Spot] {
  const along = { x: Math.sin(state.facing), z: Math.cos(state.facing) };
  const reach = kind.length / 2 - bumpRadiusOf(kind);
  return [
    { x: state.x + along.x * reach, z: state.z + along.z * reach },
    { x: state.x - along.x * reach, z: state.z - along.z * reach },
  ];
}

/** The circle the bodywork bumps into things with. */
export function bumpRadiusOf(kind: VehicleKind): number {
  return (kind.width / 2) * DRIVING.bumpRadiusFrac;
}

/** True when a vehicle in this pose is clear of everything in `obstacles`. */
export function driveIsClear(state: DriveState, kind: VehicleKind, obstacles: Obstacles): boolean {
  const radius = bumpRadiusOf(kind);
  for (const end of endsOf(state, kind)) {
    if (!isWalkable(end.x, end.z, radius, obstacles)) return false;
  }
  return true;
}

/**
 * One step of a drive that cannot be driven through a building.
 *
 * `stepDrive` is the rule; this is the rule with the world in the way. A
 * step that would put either end of the vehicle inside something is not
 * taken: the vehicle keeps the heading and the steering the player asked
 * for — so turning the wheel while nosed against a wall still turns the
 * wheels, and backing off a kerb works — and the speed goes to nothing,
 * which is what hitting a wall at walking pace does.
 */
export function stepDriveClear(
  state: DriveState,
  input: DriveInput,
  kind: VehicleKind,
  seconds: number,
  obstacles: Obstacles,
): DriveState {
  const next = stepDrive(state, input, kind, seconds);
  if (driveIsClear(next, kind, obstacles)) return next;
  const held: DriveState = {
    x: state.x,
    z: state.z,
    facing: next.facing,
    speedMps: 0,
    steer: next.steer,
    coveredM: state.coveredM,
  };
  /* A heading the body cannot take either — nosed into a corner with the
     wheel over — leaves the vehicle exactly as it was rather than turning
     it into the wall it has just been stopped by. */
  return driveIsClear(held, kind, obstacles) ? held : { ...state, steer: next.steer, speedMps: 0 };
}
