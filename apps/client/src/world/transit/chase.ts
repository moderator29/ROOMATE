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
): ChaseShot {
  const back = lens.backM * Math.max(C.shortest, clear);
  const [sin, cos] = [Math.sin(bearing), Math.cos(bearing)];
  const x = car.x - sin * back;
  const z = car.z - cos * back;
  const y = Math.max(lens.upM, clearOfCar(x, z, car));
  /* Raised, it looks further down, so the car it was raised over stays in the picture. */
  const slope = Math.tan(lens.pitchDeg * DEG) + (y - lens.upM) / Math.max(back, 1);
  return {
    eye: { x, y, z },
    look: { x: x + sin * lens.backM, y: y - slope * lens.backM, z: z + cos * lens.backM },
    fov: lens.fov,
  };
}
