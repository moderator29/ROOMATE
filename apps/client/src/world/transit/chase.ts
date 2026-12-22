/**
 * The view while he drives: a lens on a stiff arm behind the car.
 *
 * Stiff on purpose. The camera on foot trails its subject and takes up the
 * slack; at eleven metres a second that is three metres of car sliding away
 * up the picture and back at every light. Here only the bearing, the pace
 * and the wall behind are eased, and the car stays where it is in the frame.
 *
 * Pure, on plain numbers: the rig hands in where the car is and is told
 * where the lens goes.
 */

import { CAMERA, DRIVE_VIEW } from '@roomate/content';

const C = DRIVE_VIEW.chase;
const DEG = Math.PI / 180;

/** The car as the lens has to know it, on the road. */
export interface ChasedCar {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly length: number;
  readonly width: number;
  readonly height: number;
}

export interface ChaseLens {
  readonly backM: number;
  readonly upM: number;
  readonly pitchDeg: number;
  readonly fov: number;
}

/** The lens for this window, at this pace (0 standing, 1 flat out), behind a car this long. */
export function chaseLens(aspect: number, pace: number, lengthM: number): ChaseLens {
  const span = CAMERA.landscapeAspect - CAMERA.portraitAspect;
  const t = Math.min(1, Math.max(0, (aspect - CAMERA.portraitAspect) / span));
  const mix = (key: keyof ChaseLens): number => C.upright[key] + (C.wide[key] - C.upright[key]) * t;
  const arm = 1 + C.paceArm * pace;
  const longer = (lengthM - C.carM) / 2;
  return {
    backM: mix('backM') * arm + longer,
    upM: mix('upM') * arm,
    pitchDeg: mix('pitchDeg'),
    fov: mix('fov') + C.paceFovDeg * pace,
  };
}

const smooth = (t: number): number => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

/**
 * How high the lens has to be to stay out of the car: any height where it is
 * clear of the bodywork, over the roof where it is not, and a slope between
 * the two so nothing jumps.
 */
export function clearOfCar(x: number, z: number, car: ChasedCar): number {
  const dx = x - car.x;
  const dz = z - car.z;
  const [sin, cos] = [Math.sin(car.facing), Math.cos(car.facing)];
  const across = Math.max(0, Math.abs(dx * cos - dz * sin) - car.width / 2);
  const along = Math.max(0, Math.abs(dx * sin + dz * cos) - car.length / 2);
  const near = smooth((2 * C.offCarM - Math.hypot(across, along)) / C.offCarM);
  return (car.height + C.roofM) * near;
}

/** Another vehicle, as the lens has to know it. */
export interface OtherVehicle {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly topM: number;
}

/** This near a vehicle the lens is over its roof whether or not it has had time to get there. */
const HARD_M = 0.25;

const offBox = (x: number, z: number, box: OtherVehicle): number =>
  Math.hypot(Math.max(box.minX - x, 0, x - box.maxX), Math.max(box.minZ - z, 0, z - box.maxZ));

/** How high the lens has to be to stay out of every other vehicle: over the roof at one, on a slope beside it. */
export function clearOfOthers(
  x: number,
  z: number,
  others: readonly OtherVehicle[],
  fromM: number = C.overOthersM,
): number {
  let high = 0;
  for (const box of others) {
    const near = smooth((2 * fromM - offBox(x, z, box)) / fromM);
    if (near > 0) high = Math.max(high, (box.topM + C.roofM) * near);
  }
  return high;
}

/** The share of the arm, out from the car's tail, with no other vehicle in it. */
export function openBehind(
  car: ChasedCar,
  bearing: number,
  backM: number,
  others: readonly OtherVehicle[],
): number {
  const [sin, cos] = [Math.sin(bearing), Math.cos(bearing)];
  for (let d = car.length / 2; d < backM; d += 0.2) {
    const [x, z] = [car.x - sin * d, car.z - cos * d];
    if (others.some((box) => offBox(x, z, box) < C.offOthersM)) return d / backM;
  }
  return 1;
}

/** Which way he is taking the car, kept between frames. */
export interface LookBack {
  readonly back: boolean;
  /** Seconds he has been going the other way. */
  readonly for: number;
}

export const LOOK_AHEAD: LookBack = { back: false, for: 0 };

/** One frame: the view turns to look behind once he is really backing, and not at a touch of it. */
export function stepLookBack(state: LookBack, speedMps: number, seconds: number): LookBack {
  const other = state.back ? speedMps > C.backMps : speedMps < -C.backMps;
  if (!other) return state.for === 0 ? state : { back: state.back, for: 0 };
  const held = state.for + seconds;
  return held >= C.backSeconds ? { back: !state.back, for: 0 } : { back: state.back, for: held };
}

export interface ChaseShot {
  readonly eye: { readonly x: number; readonly y: number; readonly z: number };
  /** The way it looks, a point some metres down the lens. */
  readonly look: { readonly x: number; readonly y: number; readonly z: number };
  readonly fov: number;
}

/**
 * Where the lens goes, looking along `bearing` (radians, 0 towards +Z).
 * `clear` is how much of the arm has no wall in it, 0 to 1.
 */
export function chaseShot(
  car: ChasedCar,
  lens: ChaseLens,
  bearing: number,
  clear: number,
  others: readonly OtherVehicle[] = [],
  lift = 0,
): ChaseShot {
  const back = lens.backM * Math.max(C.shortest, clear);
  const [sin, cos] = [Math.sin(bearing), Math.cos(bearing)];
  const x = car.x - sin * back;
  const z = car.z - cos * back;
  const y = Math.max(lens.upM, clearOfCar(x, z, car), lift, clearOfOthers(x, z, others, HARD_M));
  /* Raised, it looks further down, so the car it was raised over stays in the picture. */
  const slope = Math.tan(lens.pitchDeg * DEG) + (y - lens.upM) / Math.max(back, 1);
  return {
    eye: { x, y, z },
    look: { x: x + sin * lens.backM, y: y - slope * lens.backM, z: z + cos * lens.backM },
    fov: lens.fov,
  };
}

/** A drag round the car, in degrees, and whether the finger is still on it. */
export interface LookRound {
  readonly yaw: number;
  readonly tilt: number;
  readonly held: boolean;
}

/** Everything the view keeps between frames. */
export interface ChaseState {
  /** 0 on foot, 1 in the chase view. */
  readonly share: number;
  /** The way it looks, degrees, before the player's own drag. */
  readonly way: number;
  readonly pace: number;
  /** How far it has come round to his side of the car, 0 to 1. */
  readonly side: number;
  /** The window's shape as the lens has it: a turned phone is eased, not cut. */
  readonly aspect: number;
  /** How much of the arm is clear of walls. */
  readonly clear: number;
  /** And of other vehicles. */
  readonly behind: number;
  /** How high other vehicles have it, metres. */
  readonly lift: number;
  readonly back: LookBack;
  /** His drag as it is drawn, easing home once he has let go and is moving. */
  readonly round: { readonly yaw: number; readonly tilt: number };
}

export const ON_FOOT: ChaseState = {
  share: 0,
  way: 0,
  pace: 0,
  side: 0,
  aspect: 0,
  clear: 1,
  behind: 1,
  lift: 0,
  back: LOOK_AHEAD,
  round: { yaw: 0, tilt: 0 },
};

export interface ChaseInput {
  /** At the wheel, and nobody else holds the camera. */
  readonly riding: boolean;
  readonly car: ChasedCar;
  readonly speedMps: number;
  /** How near flat out, 0 to 1. */
  readonly pace: number;
  readonly aspect: number;
  readonly drag: LookRound;
  /** The way the lens on foot looks this frame, degrees: where the view starts from. */
  readonly footWay: number;
  /** The share of a level arm that has no building in it, from the car, looking along `bearing`. */
  readonly openArm: (bearing: number, backM: number, upM: number) => number;
  /** Every vehicle there is but his own. */
  readonly others: readonly OtherVehicle[];
  readonly reducedMotion: boolean;
}

export interface ChaseFrame {
  readonly state: ChaseState;
  /** The view from the car, or null when it has no part in this frame. */
  readonly shot: ChaseShot | null;
  /** How much of it to use, 0 to 1, already eased at both ends. */
  readonly weight: number;
  /** The way it looks, degrees: what the stick is read against. */
  readonly way: number;
}

const easeOver = (seconds: number, ms: number): number => 1 - Math.exp((-seconds * 1000) / ms);
const shortWay = (from: number, to: number): number =>
  ((((to - from + 180) % 360) + 360) % 360) - 180;

/**
 * One frame of the view at the wheel. With `seconds` at 0 (the loading door
 * is shut, the game is paused) nothing moves. With reduced motion it is a
 * cut and not a glide, and speed changes neither the arm nor the lens.
 */
export function stepChase(last: ChaseState, input: ChaseInput, seconds: number): ChaseFrame {
  const calm = input.reducedMotion;
  const by = (ms: number): number => (calm ? (seconds > 0 ? 1 : 0) : easeOver(seconds, ms));
  let share = last.share + ((input.riding ? 1 : 0) - last.share) * by(C.easeMs);
  if (!input.riding && share < 0.002) share = 0;
  if (share === 0) return { state: ON_FOOT, shot: null, weight: 0, way: input.footWay };

  const fresh = last.share === 0;
  const back = input.riding ? stepLookBack(last.back, input.speedMps, seconds) : last.back;
  const nose = input.car.facing / DEG + (back.back ? 180 : 0);
  const from = fresh ? input.footWay : last.way;
  const way = from + shortWay(from, nose) * by(C.turnMs);

  /* His own look round: his while he holds it, and while he stands. Moving, it goes home. */
  const moving = Math.abs(input.speedMps) > C.backMps;
  const home = input.drag.held || !moving ? 0 : easeOver(seconds, C.lookHomeMs / 3);
  const start = input.drag.held || fresh ? input.drag : last.round;
  const round = { yaw: start.yaw * (1 - home), tilt: start.tilt * (1 - home) };

  const pace = last.pace + ((calm ? 0 : input.pace) - last.pace) * by(C.paceEaseMs);
  const aspect = fresh ? input.aspect : last.aspect + (input.aspect - last.aspect) * by(C.aspectMs);
  const lens = chaseLens(aspect, pace, input.car.length);
  const slow =
    1 - smooth((Math.abs(input.speedMps) - C.sideFullMps) / (C.sideGoneMps - C.sideFullMps));
  const side = last.side + ((calm || back.back ? 0 : slow) - last.side) * by(C.sideMs);
  const bearing = (way + round.yaw - side * C.sideDeg) * DEG;
  const open = input.openArm(bearing, lens.backM, lens.upM);
  const clear = last.clear + (open - last.clear) * by(open < last.clear ? C.wallInMs : C.wallOutMs);
  /* Eased both ways: the roof line keeps it out of a van it has not backed off from yet. */
  const room = openBehind(input.car, bearing, lens.backM, input.others);
  const behind = fresh
    ? room
    : last.behind + (room - last.behind) * by(room < last.behind ? C.othersInMs : C.othersOutMs);
  const arm = lens.backM * Math.max(C.shortest, Math.min(clear, open, behind));
  const over = clearOfOthers(
    input.car.x - Math.sin(bearing) * arm,
    input.car.z - Math.cos(bearing) * arm,
    input.others,
  );
  const lift = last.lift + (over - last.lift) * by(over > last.lift ? C.riseMs : C.sinkMs);
  const shot = chaseShot(
    input.car,
    { ...lens, pitchDeg: lens.pitchDeg + round.tilt },
    bearing,
    Math.min(clear, open, behind),
    input.others,
    lift,
  );
  return {
    state: { share, way, pace, side, aspect, clear, behind, lift, back, round },
    shot,
    weight: smooth(share),
    way: way + round.yaw,
  };
}

/**
 * The view from the car laid over the view on foot, `weight` of the way:
 * position, aim and lens in one go. On its way in or out it may pass over
 * the car and never through it.
 */
export function blendShots(
  foot: ChaseShot,
  car: ChaseShot,
  weight: number,
  body: ChasedCar,
  others: readonly OtherVehicle[] = [],
): ChaseShot {
  const mix = (a: number, b: number): number => a + (b - a) * weight;
  const eye = {
    x: mix(foot.eye.x, car.eye.x),
    y: mix(foot.eye.y, car.eye.y),
    z: mix(foot.eye.z, car.eye.z),
  };
  return {
    eye: {
      ...eye,
      y: Math.max(
        eye.y,
        clearOfCar(eye.x, eye.z, body),
        clearOfOthers(eye.x, eye.z, others, HARD_M),
      ),
    },
    look: {
      x: mix(foot.look.x, car.look.x),
      y: mix(foot.look.y, car.look.y),
      z: mix(foot.look.z, car.look.z),
    },
    fov: mix(foot.fov, car.fov),
  };
}
