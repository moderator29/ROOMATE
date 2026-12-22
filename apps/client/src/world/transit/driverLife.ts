/**
 * What the driver does with himself at the wheel, over the clip that holds
 * it: his head goes into the corner before the car does, his weight goes
 * with it, and when he pulls up he has a look in the mirror. A still shape
 * behind glass is luggage.
 *
 * Pure: numbers in, numbers out. `DriveSeat` keeps the state and hands the
 * answer to his rig.
 */

import { DRIVER_LIFE as L } from '@roomate/content';

export interface DriverLife {
  /** Seconds left of the look in the mirror; 0 when he is not looking. */
  readonly mirror: number;
  /** He has been going fast enough for a stop to be worth a look. */
  readonly rolling: boolean;
}

export const AT_EASE: DriverLife = { mirror: 0, rolling: false };

export function stepDriverLife(life: DriverLife, speedMps: number, seconds: number): DriverLife {
  const pace = Math.abs(speedMps);
  if (pace > L.mirrorAfterMps) return { mirror: 0, rolling: true };
  if (life.rolling && pace < L.stoppedMps) return { mirror: L.mirrorSeconds, rolling: false };
  if (life.mirror === 0) return life;
  return { ...life, mirror: Math.max(0, life.mirror - seconds) };
}

export interface DriverPose {
  /** Where he looks, off the nose of the car: radians, left positive; up positive. */
  readonly look: { readonly yaw: number; readonly pitch: number };
  /** How far over he leans, radians to the left. */
  readonly lean: number;
  /** How far along the seat to his door he has shifted, metres. */
  readonly shift: number;
  /** How far he sits up out of the seat, metres. */
  readonly lift: number;
}

/**
 * `asked` is the wheel the thumb wants and `share` how near flat out he is.
 * The look follows the thumb and the lean follows the car, so the head leads.
 * `out` is how far he has settled into his way of driving, 0 to 1: out of the
 * window, or under an open roof sat up with his ears through it.
 */
export function driverPose(
  life: DriverLife,
  asked: number,
  steer: number,
  share: number,
  out = 0,
  roof = false,
): DriverPose {
  const look =
    life.mirror > 0
      ? { yaw: -L.mirrorYaw, pitch: L.mirrorPitch }
      : { yaw: asked * L.lookYaw + out * (1 - share) * (1 - Math.abs(asked)) * L.outYaw, pitch: 0 };
  const lean = steer * share * L.leanRad;
  return roof
    ? { look, lean: lean * 0.4, shift: -out * L.roof.inM, lift: out * L.roof.liftM }
    : { look, lean: lean + out * L.outRad, shift: out * L.outM, lift: 0 };
}
