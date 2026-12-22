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
  /**
   * Whether the straight line between two points passes through something
   * solid. Left out, nothing is solid: a place whose walls the server does
   * not hold.
   */
  readonly blocked?: (from: Spot, to: Spot) => boolean;
  /** How long a pose is held back at a wall before it is believed again. */
  readonly blockedResyncMs?: number;
}

export interface Spot {
  readonly x: number;
  readonly z: number;
}

export interface HeldPose extends Pose {
  readonly seq: number;
  /** Server milliseconds it was accepted. */
  readonly at: number;
  /** Server milliseconds since which it has been held back at a wall, if it is. */
  readonly blockedSince?: number | undefined;
}

/**
 * Whether the segment from `from` to `to` passes through the box. The slab
 * test: the stretch of the segment inside the box on each axis, and whether
 * the two stretches overlap. Touching an edge is not passing through.
 */
export function crossesBox(from: Spot, to: Spot, box: Bounds): boolean {
  let enter = 0;
  let leave = 1;
  const axes = [
    [from.x, to.x - from.x, box.minX, box.maxX],
    [from.z, to.z - from.z, box.minZ, box.maxZ],
  ] as const;
  for (const [start, delta, low, high] of axes) {
    if (delta === 0) {
      if (start <= low || start >= high) return false;
      continue;
    }
    const a = (low - start) / delta;
    const b = (high - start) / delta;
    enter = Math.max(enter, Math.min(a, b));
    leave = Math.min(leave, Math.max(a, b));
    if (enter >= leave) return false;
  }
  return true;
}

/** Whether the segment passes through any of the boxes. */
export function crossesAny(from: Spot, to: Spot, boxes: readonly Bounds[]): boolean {
  for (const box of boxes) {
    if (crossesBox(from, to, box)) return true;
  }
  return false;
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

  /*
   * A wall in the way. The raccoon stays where the server last believed it,
   * so everybody else sees it stop at the wall it walked into on a rewritten
   * client. If the two sides still disagree after `blockedResyncMs` the pose
   * is believed: a real client and the server can differ about a wall for
   * honest reasons (a first frame after a stall, a door), and a raccoon
   * frozen for good on everybody else's screen is the worse failure.
   */
  let blockedSince: number | undefined;
  if (held !== null && limits.blocked?.(held, target) === true) {
    const since = held.blockedSince ?? now;
    if (now - since < (limits.blockedResyncMs ?? Number.POSITIVE_INFINITY)) {
      target = { x: held.x, z: held.z };
      blockedSince = since;
    }
  }
  return {
    blockedSince,
    x: target.x,
    z: target.z,
    facing: wrapAngle(reported.facing),
    speed: clamp(reported.speed, 0, limits.maxSpeed),
    seq: reported.seq,
    at: now,
  };
}
