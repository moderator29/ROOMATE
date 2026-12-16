/**
 * Riding the train, as a pure function of time (`TRAIN_RIDE` in content):
 * seconds in, everything the scene draws out. No clock, no randomness.
 *
 * The train stands still in the station's frame once it has run in; from
 * then on the world moves past it. So `worldShiftM` is how far the station
 * is displaced along the track: negative as the train pulls away (the
 * station slides back), positive as it runs into the next one (the station
 * slides in from ahead and stops square to the doors).
 */

import { TRAIN_RIDE } from '@roomate/content';

export type TrainRidePhase =
  | 'waiting'
  | 'approach'
  | 'doors-open'
  | 'boarding'
  | 'sitting'
  | 'doors-close'
  | 'departing'
  | 'cruising'
  | 'arriving'
  | 'doors-reopen'
  | 'rising'
  | 'alighting'
  | 'done';

type Point = readonly [number, number];

export interface TrainRidePlayer {
  readonly x: number;
  readonly z: number;
  /** Radians, 0 is +z. */
  readonly facing: number;
  /** Metres a second, for the walk clip. */
  readonly speed: number;
  /** On the cushion (or settling onto it). */
  readonly seated: boolean;
  /** Inside the car: the aisle walk is shorter-stepped. */
  readonly aboard: boolean;
}

export interface TrainRideFrame {
  readonly phase: TrainRidePhase;
  /** Where the train's cab is from its stop, metres (negative: still running in). */
  readonly trainOffsetM: number;
  /** How far the world is displaced along the track, metres (see above). */
  readonly worldShiftM: number;
  /** Which station is in sight: the one he left, the one he is going to, or neither. */
  readonly station: 'from' | 'to' | 'none';
  /** The train's speed through the world, metres a second. */
  readonly speedMps: number;
  /** Metres run since the doors closed: the lineside scenery scrolls by this. */
  readonly runM: number;
  /** 0 shut, 1 open. */
  readonly doors: number;
  readonly player: TrainRidePlayer;
  /** 0 to 1: how far through the ride. */
  readonly progress: number;
}

export interface TrainRideBeats {
  readonly approach: number;
  readonly stopped: number;
  readonly doorsOpen: number;
  readonly stepIn: number;
  readonly atStand: number;
  readonly seated: number;
  readonly closing: number;
  readonly shut: number;
  readonly cruise: number;
  readonly brake: number;
  readonly stoppedThere: number;
  readonly reopened: number;
  readonly rise: number;
  readonly risen: number;
  readonly out: number;
  readonly end: number;
}

const R = TRAIN_RIDE;
const PL = R.places;

/** The way in: platform, doorway, vestibule, aisle, the spot before the seat. */
const BOARD_PATH: readonly Point[] = [PL.wait, PL.doorway, PL.vestibule, PL.aisle, PL.stand];
/** The way out: up off the seat, to the doors, and on along the platform. */
const ALIGHT_PATH: readonly Point[] = [
  PL.stand,
  PL.aisle,
  PL.vestibule,
  PL.doorway,
  PL.out,
  PL.onward,
];

function length(path: readonly Point[]): number {
  let total = 0;
  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1];
    const b = path[i];
    if (a === undefined || b === undefined) continue;
    total += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return total;
}

const BOARD_M = length(BOARD_PATH);
const ALIGHT_M = length(ALIGHT_PATH);
/** One average pace for a walk that is partly platform and partly aisle. */
const PACE = (R.walkMps + R.aisleMps) / 2;
const ACCEL_SECONDS = R.cruiseMps / R.accelMps2;
/** Seconds to turn his back to the seat before he lowers onto it. */
const SIT_TURN_S = 0.35;
const ACCEL_M = 0.5 * R.accelMps2 * ACCEL_SECONDS * ACCEL_SECONDS;

/** Seconds at which each beat happens, for a cruise of `cruiseSeconds`. */
export function trainRideBeats(cruiseSeconds: number = R.cruiseSeconds): TrainRideBeats {
  const cruise = Math.max(0, cruiseSeconds);
  const approach = R.waitSeconds;
  const stopped = approach + R.approachSeconds;
  const doorsOpen = stopped + R.doorsSeconds;
  const stepIn = doorsOpen + R.stepInAfterSeconds;
  const atStand = stepIn + BOARD_M / PACE;
  const seated = atStand + R.sitSeconds;
  const closing = seated + R.closeAfterSeatedSeconds;
  const shut = closing + R.doorsSeconds;
  const cruiseAt = shut + ACCEL_SECONDS;
  const brake = cruiseAt + cruise;
  const stoppedThere = brake + ACCEL_SECONDS;
  const reopened = stoppedThere + R.doorsSeconds;
  const rise = reopened + R.stepInAfterSeconds;
  const risen = rise + R.riseSeconds;
  const out = risen + ALIGHT_M / PACE;
  return {
    approach,
    stopped,
    doorsOpen,
    stepIn,
    atStand,
    seated,
    closing,
    shut,
    cruise: cruiseAt,
    brake,
    stoppedThere,
    reopened,
    rise,
    risen,
    out,
    end: out + R.afterSeconds,
  };
}

/** The whole ride's length in seconds. */
export function trainRideSeconds(cruiseSeconds: number = R.cruiseSeconds): number {
  return trainRideBeats(cruiseSeconds).end;
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

/** A smooth 0 to 1 over `u`. */
function ease(u: number): number {
  const c = clamp01(u);
  return c * c * (3 - 2 * c);
}

/** Where a walker is `metres` along a path, and which way he faces. */
export function alongPath(
  path: readonly Point[],
  metres: number,
): { readonly x: number; readonly z: number; readonly facing: number } {
  let left = Math.max(0, metres);
  let facing = 0;
  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1];
    const b = path[i];
    if (a === undefined || b === undefined) continue;
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const span = Math.hypot(dx, dz);
    if (span > 1e-6) facing = Math.atan2(dx, dz);
    if (left <= span) {
      const u = span > 1e-6 ? left / span : 1;
      return { x: a[0] + dx * u, z: a[1] + dz * u, facing };
    }
    left -= span;
  }
  const last = path[path.length - 1] ?? [0, 0];
  return { x: last[0], z: last[1], facing };
}

/** Metres from the start of a constant-pull run of `seconds` (to cruise, then cruise). */
function runFrom(seconds: number): number {
  const t = Math.max(0, seconds);
  if (t <= ACCEL_SECONDS) return 0.5 * R.accelMps2 * t * t;
  return ACCEL_M + (t - ACCEL_SECONDS) * R.cruiseMps;
}

/** Facing he turns to between two headings, shortest way, by `u`. */
function turnTo(from: number, to: number, u: number): number {
  let d = to - from;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return from + d * ease(u);
}

/** The ride at `seconds`, for a cruise of `cruiseSeconds`. */
export function trainRideAt(
  seconds: number,
  cruiseSeconds: number = R.cruiseSeconds,
): TrainRideFrame {
  const b = trainRideBeats(cruiseSeconds);
  const t = Math.max(0, seconds);

  /* The train running in: even braking from `approachMetres` out to the stop. */
  const inU = clamp01((t - b.approach) / R.approachSeconds);
  const trainOffsetM =
    t < b.approach ? -Number.POSITIVE_INFINITY : -R.approachMetres * (1 - inU) ** 2;
  const arrivingMps =
    t < b.approach || t >= b.stopped ? 0 : (2 * R.approachMetres * (1 - inU)) / R.approachSeconds;

  /* The doors: open at the first stop, shut for the run, open at the second. */
  const doors =
    t < b.shut
      ? clamp01((t - b.stopped) / R.doorsSeconds) * (1 - clamp01((t - b.closing) / R.doorsSeconds))
      : clamp01((t - b.stoppedThere) / R.doorsSeconds);

  /* The run between: away from the first station, a cruise, into the second. */
  const sinceShut = t - b.shut;
  const runTotal = 2 * ACCEL_M + cruiseSeconds * R.cruiseMps;
  let runM = 0;
  let speedMps = arrivingMps;
  if (t >= b.stoppedThere) {
    runM = runTotal;
    speedMps = 0;
  } else if (t >= b.brake) {
    const into = t - b.brake;
    runM = runTotal - 0.5 * R.accelMps2 * (ACCEL_SECONDS - into) ** 2;
    speedMps = R.cruiseMps - R.accelMps2 * into;
  } else if (sinceShut > 0) {
    runM = runFrom(sinceShut);
    speedMps = Math.min(R.cruiseMps, R.accelMps2 * sinceShut);
  }
  const remaining = runTotal - runM;
  let station: TrainRideFrame['station'] = 'from';
  let worldShiftM = 0;
  if (t >= b.shut) {
    if (runM <= R.stationReachM) {
      worldShiftM = -runM;
    } else if (remaining <= R.stationReachM) {
      station = 'to';
      worldShiftM = remaining;
    } else {
      station = 'none';
    }
  }
  if (t >= b.stoppedThere) {
    station = 'to';
    worldShiftM = 0;
  }

  /* Him: waiting, walking in, sitting, riding, rising, walking out. */
  let player: TrainRidePlayer;
  const wait = { x: PL.wait[0], z: PL.wait[1] };
  if (t < b.stepIn) {
    /* Facing the track, then turning to the door as it opens. */
    const toDoor = Math.atan2(PL.doorway[0] - wait.x, PL.doorway[1] - wait.z);
    player = {
      x: wait.x,
      z: wait.z,
      facing: turnTo(0, toDoor, (t - b.stopped) / R.doorsSeconds),
      speed: 0,
      seated: false,
      aboard: false,
    };
  } else if (t < b.atStand) {
    const at = alongPath(BOARD_PATH, (t - b.stepIn) * PACE);
    const aboard =
      (t - b.stepIn) * PACE > Math.hypot(PL.doorway[0] - wait.x, PL.doorway[1] - wait.z);
    player = { ...at, speed: aboard ? R.aisleMps : R.walkMps, seated: false, aboard };
  } else if (t < b.rise) {
    /* Turned with his back to the seat, then back and down onto it, and riding. */
    const from = Math.atan2(PL.stand[0] - PL.aisle[0], PL.stand[1] - PL.aisle[1]);
    const back = ease((t - b.atStand - SIT_TURN_S) / (R.sitSeconds - SIT_TURN_S));
    player = {
      x: PL.stand[0] + (PL.seat[0] - PL.stand[0]) * back,
      z: PL.stand[1] + (PL.seat[1] - PL.stand[1]) * back,
      facing: turnTo(from, R.seatFacing, (t - b.atStand) / SIT_TURN_S),
      speed: 0,
      seated: t >= b.atStand + SIT_TURN_S,
      aboard: true,
    };
  } else if (t < b.risen) {
    /* Up and forward off the cushion, to where he stood. */
    const up = ease((t - b.rise) / R.riseSeconds);
    player = {
      x: PL.seat[0] + (PL.stand[0] - PL.seat[0]) * up,
      z: PL.seat[1] + (PL.stand[1] - PL.seat[1]) * up,
      facing: R.seatFacing,
      speed: 0,
      seated: false,
      aboard: true,
    };
  } else {
    const walked = (t - b.risen) * PACE;
    const at =
      walked <= ALIGHT_M ? alongPath(ALIGHT_PATH, walked) : alongPath(ALIGHT_PATH, ALIGHT_M);
    const moving = walked <= ALIGHT_M;
    const inCar = walked < length(ALIGHT_PATH.slice(0, 4));
    player = {
      ...at,
      speed: moving ? (inCar ? R.aisleMps : R.walkMps) : 0,
      seated: false,
      aboard: inCar,
    };
  }

  const phase: TrainRidePhase =
    t < b.approach
      ? 'waiting'
      : t < b.stopped
        ? 'approach'
        : t < b.stepIn
          ? 'doors-open'
          : t < b.atStand
            ? 'boarding'
            : t < b.closing
              ? 'sitting'
              : t < b.shut
                ? 'doors-close'
                : t < b.cruise
                  ? 'departing'
                  : t < b.brake
                    ? 'cruising'
                    : t < b.stoppedThere
                      ? 'arriving'
                      : t < b.rise
                        ? 'doors-reopen'
                        : t < b.risen
                          ? 'rising'
                          : t < b.end
                            ? 'alighting'
                            : 'done';

  return {
    phase,
    trainOffsetM: Number.isFinite(trainOffsetM) ? trainOffsetM : -R.approachMetres * 4,
    worldShiftM,
    station,
    speedMps,
    runM,
    doors,
    player,
    progress: clamp01(t / b.end),
  };
}
