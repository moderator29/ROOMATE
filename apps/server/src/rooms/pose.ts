/**
 * Believing a pose, as far as it can be believed.
 *
 * In the shipped game the player's own device moves its raccoon: it walks
 * the flat with the flat's walls, drives the street with the street's, and
 * sits on the sofa where the sofa is. That prediction is the one thing a
 * client is allowed (CLAUDE.md §8), and it reports the result as a pose.
 *
 * The server does not take the pose on trust. It keeps the last one it
 * accepted and when, and a new one may only be as far from it as the
 * fastest thing in the game could have gone in the time between, plus a
 * little slack. Further than that and the raccoon is moved as far as was
 * possible toward it and no further. It is also kept inside the place's
 * bounds. Out of order, a pose is dropped.
 *
 * Pure and clock-free: the caller passes the time in.
 */

import type { Pose } from '@roomate/shared';

export interface Bounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export interface PoseLimits {
  /** Metres a second. */
  readonly maxSpeed: number;
  /** Metres allowed on top, whatever the time. */
  readonly slack: number;
  readonly bounds: Bounds;
}

export interface HeldPose extends Pose {
  readonly seq: number;
  /** Server milliseconds it was accepted. */
  readonly at: number;
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

/** Keep a point inside the bounds. */
export function within(bounds: Bounds, x: number, z: number): { x: number; z: number } {
  return { x: clamp(x, bounds.minX, bounds.maxX), z: clamp(z, bounds.minZ, bounds.maxZ) };
}

/** Wrap an angle into (-π, π], so a stored facing never grows without end. */
export function wrapAngle(angle: number): number {
  const tau = Math.PI * 2;
  const wrapped = ((((angle + Math.PI) % tau) + tau) % tau) - Math.PI;
  return wrapped === -Math.PI ? Math.PI : wrapped;
}

/**
 * The pose the server will hold, given the one it held and the one reported.
 *
 * Returns null for a pose older than the one already held.
 */
export function acceptPose(
  held: HeldPose | null,
  reported: Pose & { readonly seq: number },
  now: number,
  limits: PoseLimits,
): HeldPose | null {
  if (held !== null && reported.seq <= held.seq) return null;

  let target = within(limits.bounds, reported.x, reported.z);
  if (held !== null) {
    const seconds = Math.max(0, now - held.at) / 1000;
    const reach = limits.maxSpeed * seconds + limits.slack;
    const dx = target.x - held.x;
    const dz = target.z - held.z;
    const distance = Math.hypot(dx, dz);
    if (distance > reach) {
      const k = reach / distance;
      target = { x: held.x + dx * k, z: held.z + dz * k };
    }
  }

  return {
    x: target.x,
    z: target.z,
    facing: wrapAngle(reported.facing),
    speed: clamp(reported.speed, 0, limits.maxSpeed),
    seq: reported.seq,
    at: now,
  };
}
