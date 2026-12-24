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
 * Tuning is `DRIVING` in `packages/content`. Nothing here is a typed-in
 * number.
 */

import { DRIVING, MOVEMENT, type VehicleKind } from '@roomate/content';
import { isWalkable, type Bounds, type Obstacles } from '../world/collision.js';
import { corridorGap, type CorridorVehicle } from './yield.js';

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
  /** Which way the street under it runs, radians, if it is on one: what it straightens to. */
  readonly road?: number | undefined;
  /** How far to its right its own lane is, metres, if the street has one: under nought, to its left. */
  readonly laneRightM?: number | undefined;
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

/** `from` moved towards `to`, by no more than `most`. */
function towards(from: number, to: number, most: number): number {
  return Math.abs(to - from) <= most ? to : from + Math.sign(to - from) * most;
}

/** The turn that eases a car nobody is steering onto the street's own line, radians. */
function straighten(
  facing: number,
  input: DriveInput,
  steer: number,
  speed: number,
  seconds: number,
): number {
  const { lane } = DRIVING;
  if (input.road === undefined || input.steer !== 0 || steer !== 0 || speed < lane.aboveMps) {
    return 0;
  }
  /* The street runs both ways: a half turn either way is the same street. */
  const off = Math.atan(Math.tan(input.road - facing));
  if (Math.abs(off) > (lane.withinDeg * Math.PI) / 180) return 0;
  const over = clamp((input.laneRightM ?? 0) * lane.degPerM, -lane.overDeg, lane.overDeg);
  return (off - (over * Math.PI) / 180) * (1 - Math.exp(-lane.perSecond * seconds));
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

  /* The throttle, the brake, or neither — in that order, because a brake
     that the throttle could cancel is not a brake. Asked to go the other way
     from the way it rolls, it brakes first. Half a push is half the speed,
     held there, not full speed arrived at slowly. */
  const throttle = clamp(input.throttle, -1, 1);
  const wanted = throttle * (throttle < 0 ? -floor : top);
  let speed = state.speedMps;
  if (input.brake || throttle * speed < 0) {
    speed = towards(speed, 0, DRIVING.brakeMps2 * seconds);
  } else if (Math.abs(speed) > Math.abs(wanted)) {
    speed = towards(speed, wanted, DRIVING.coastMps2 * seconds);
  } else {
    speed = towards(speed, wanted, DRIVING.accelMps2 * seconds);
  }
  speed = clamp(speed, floor, top);
  if (Math.abs(speed) < DRIVING.stoppedMps && input.throttle === 0) speed = 0;

  /*
   * The wheels come over at their own rate rather than snapping to the
   * stick: a steer that is instant looks like the car sliding sideways,
   * and the front wheels are drawn from this number.
   */
  const fast = Math.min(1, Math.abs(speed) / Math.max(top, 0.001));
  const want = clamp(input.steer, -1, 1);
  const back = Math.abs(want) < Math.abs(state.steer) ? DRIVING.steerBack : 1;
  const rate = DRIVING.steerRateRadPerS * (1 - (1 - DRIVING.steerRateAtSpeed) * fast) * back;
  const steer = towards(state.steer, want, rate * seconds);

  /*
   * How much of that becomes a turn. Proportional to speed, so a standing
   * car does not pivot on the spot, and slacker the faster it goes. In
   * reverse the car turns the other way about, which is what makes backing
   * into a space feel like backing into a space.
   */
  const bite = 1 - (1 - DRIVING.steerAtSpeed) * fast;
  const turn = steer * DRIVING.turnPerSteer * bite * speed * seconds;
  const facing = state.facing + turn + straighten(state.facing, input, steer, speed, seconds);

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

/** Which side a raccoon gets out on: his own, or across the car from it. */
export type ExitSide = 'driver' | 'far';

/** Where a raccoon is put down when they get out: beside the door on that side. */
export function exitSpot(state: DriveState, kind: VehicleKind, side: ExitSide = 'driver'): Spot {
  const door = doorSpot(state, kind);
  if (side === 'driver') return door;
  const across = { x: Math.cos(state.facing), z: -Math.sin(state.facing) };
  const out = kind.width + DRIVING.doorAcrossM * 2;
  return { x: door.x - across.x * out, z: door.z - across.z * out };
}

/** How far a raccoon standing here is from the nearer of the two front doors. */
export function doorAway(state: DriveState, kind: VehicleKind, at: Spot): number {
  const away = (side: ExitSide): number => {
    const door = exitSpot(state, kind, side);
    return Math.hypot(door.x - at.x, door.z - at.z);
  };
  return Math.min(away('driver'), away('far'));
}

/** Whether a raccoon standing here can get in: put down on the far side, he can get back in from it. */
export function canEnter(state: DriveState, kind: VehicleKind, at: Spot): boolean {
  return isParked(state) && doorAway(state, kind, at) <= DRIVING.enterReachM;
}

/** What there is round a car somebody is getting out of. */
export interface AroundCar {
  /** Everything with wheels, standing or not, as boxes on the ground. */
  readonly vehicles: readonly Bounds[];
  readonly obstacles: Obstacles;
  /** The side the pavement is on; null off a street. */
  readonly kerb: ExitSide | null;
  /** What is rolling just now, but for the car itself. */
  readonly coming: readonly CorridorVehicle[];
}

/**
 * The side to get in and out on. On a street the kerb's, away from the
 * traffic, whichever side the wheel is on; the road's only when there is no
 * standing at the kerb. Off a street his own, unless a vehicle is close
 * beside it. `clear` is false while something that could not stop in time is
 * coming at the spot: he waits for it.
 */
export function exitSide(
  state: DriveState,
  kind: VehicleKind,
  { vehicles, obstacles, kerb, coming }: AroundCar,
): { readonly side: ExitSide; readonly clear: boolean } {
  const wide = DRIVING.besideM - DRIVING.doorAcrossM;
  const look = (side: ExitSide): { side: ExitSide; room: number; clear: boolean } => {
    const spot = exitSpot(state, kind, side);
    const clear = coming.every((one) => corridorGap(one, [spot]) === Number.POSITIVE_INFINITY);
    if (!isWalkable(spot.x, spot.z, MOVEMENT.radius, obstacles)) return { side, room: -1, clear };
    let room: number = wide;
    for (const box of vehicles) {
      const dx = Math.max(box.minX - spot.x, 0, spot.x - box.maxX);
      const dz = Math.max(box.minZ - spot.z, 0, spot.z - box.maxZ);
      room = Math.min(room, Math.hypot(dx, dz));
    }
    return { side, room, clear };
  };
  const first = look(kerb ?? 'driver');
  const other = look(first.side === 'far' ? 'driver' : 'far');
  /* At the kerb it is enough that he fits; with none, that he has it to himself. */
  const enough = kerb === null ? wide : MOVEMENT.radius;
  const fits = first.room >= enough;
  const crosses = fits
    ? !first.clear && other.clear && other.room >= enough
    : other.room > first.room;
  const { side, clear } = crosses ? other : first;
  return { side, clear };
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
