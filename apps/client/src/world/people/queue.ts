/**
 * A queue that moves, as a pure function of time (R-22).
 *
 * Every customer's place is worked out from the clock alone, so a queue
 * needs no state, starts anywhere in its cycle and costs nothing to skip.
 * One cycle: the customer at the counter is served (busy) for
 * `serveSeconds`; then they walk off along the `leave` path, and everybody
 * behind steps up one place at walking pace. The one who left walks round
 * to the back of the line and the cycle starts again with the next customer.
 */

import type { FloorPoint, QueueDef } from '@roomate/content';

export interface QueuePose {
  readonly x: number;
  readonly z: number;
  /** Radians, 0 is +Z, the convention of `Motion`. */
  readonly facing: number;
  readonly speed: number;
  /** At the counter being served. */
  readonly busy: boolean;
}

const DEG = Math.PI / 180;

function headingTo(from: FloorPoint, to: FloorPoint, fallback: number): number {
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  return dx * dx + dz * dz < 1e-8 ? fallback : Math.atan2(dx, dz);
}

/** Where along a polyline `distance` metres puts you, and which way you are going. */
function along(
  path: readonly FloorPoint[],
  distance: number,
): { x: number; z: number; facing: number } {
  let left = Math.max(0, distance);
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1] as FloorPoint;
    const b = path[i] as FloorPoint;
    const leg = Math.hypot(b.x - a.x, b.z - a.z);
    if (left <= leg && leg > 0) {
      const k = left / leg;
      return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, facing: headingTo(a, b, 0) };
    }
    left -= leg;
  }
  const end = path[path.length - 1] ?? { x: 0, z: 0 };
  const before = path[path.length - 2] ?? end;
  return { x: end.x, z: end.z, facing: headingTo(before, end, 0) };
}

function length(path: readonly FloorPoint[]): number {
  let total = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1] as FloorPoint;
    const b = path[i] as FloorPoint;
    total += Math.hypot(b.x - a.x, b.z - a.z);
  }
  return total;
}

/** The places in order: the counter first, then the line. */
function slots(def: QueueDef): readonly FloorPoint[] {
  return [def.served, ...def.line];
}

/** The way the one served walks: off, round, and into the last place in use. */
export function leavePath(def: QueueDef): readonly FloorPoint[] {
  const last = slots(def)[Math.max(0, def.people.length - 1)] ?? def.served;
  return [def.served, ...def.leave, last];
}

/** Seconds in one cycle: a serve, and the walk round to the back. */
export function queueCycle(def: QueueDef): number {
  return def.serveSeconds + length(leavePath(def)) / def.pace;
}

/** Which way somebody waiting in place `slot` faces: at the one ahead. */
function waitingFacing(def: QueueDef, slot: number): number {
  const all = slots(def);
  if (slot === 0) return def.served.facing * DEG;
  const here = all[slot] as FloorPoint;
  const ahead = all[slot - 1] as FloorPoint;
  return headingTo(here, ahead, def.served.facing * DEG);
}

/** Where customer `index` is, `seconds` after the queue started. */
export function queuePose(def: QueueDef, index: number, seconds: number): QueuePose {
  const count = def.people.length;
  const all = slots(def);
  const cycle = queueCycle(def);
  const turn = Math.floor(seconds / cycle);
  const into = seconds - turn * cycle;
  /* Each cycle everybody moves up one place; place 0 is the counter. */
  const slot = (((index - turn) % count) + count) % count;
  const here = all[slot] as FloorPoint;

  if (into < def.serveSeconds) {
    return { x: here.x, z: here.z, facing: waitingFacing(def, slot), speed: 0, busy: slot === 0 };
  }
  const walked = (into - def.serveSeconds) * def.pace;
  if (slot === 0) {
    const at = along(leavePath(def), walked);
    const done = walked >= length(leavePath(def));
    return {
      x: at.x,
      z: at.z,
      facing: done ? waitingFacing(def, count - 1) : at.facing,
      speed: done ? 0 : def.pace,
      busy: false,
    };
  }
  /* Step up into the place ahead, then wait there. */
  const ahead = all[slot - 1] as FloorPoint;
  const step = Math.hypot(ahead.x - here.x, ahead.z - here.z);
  if (walked >= step) {
    return { x: ahead.x, z: ahead.z, facing: waitingFacing(def, slot - 1), speed: 0, busy: false };
  }
  const k = walked / step;
  return {
    x: here.x + (ahead.x - here.x) * k,
    z: here.z + (ahead.z - here.z) * k,
    facing: headingTo(here, ahead, 0),
    speed: def.pace,
    busy: false,
  };
}
