/**
 * Where somebody on their rounds is, at a given second.
 *
 * A round is a loop of stops: walk a straight leg at the round's pace,
 * stand at the stop for its pause, walk on, and back to the first. The loop
 * has a fixed length in seconds, so a time is enough to place them — no
 * state, nothing to drift, and the same second draws the same pose on every
 * frame and every device.
 */

import type { RoundsDef } from '@roomate/content';

export interface RoundsPose {
  readonly x: number;
  readonly z: number;
  /** Radians, 0 is +Z, the way the rig reads facing. */
  readonly facing: number;
  /** Metres a second: the pace on a leg, nought while stopped. */
  readonly speed: number;
  /** Stopped at a stop marked busy: doing something with their paws. */
  readonly busy: boolean;
}

interface Segment {
  readonly kind: 'walk' | 'stop';
  readonly seconds: number;
  readonly fromX: number;
  readonly fromZ: number;
  readonly toX: number;
  readonly toZ: number;
  readonly facing: number;
  readonly busy: boolean;
}

const TO_RAD = Math.PI / 180;

/** The loop laid out as timed segments, worked out once per round. */
export function roundsPlan(def: RoundsDef): readonly Segment[] {
  const out: Segment[] = [];
  const stops = def.stops;
  stops.forEach((stop, i) => {
    if (stop.pause > 0) {
      out.push({
        kind: 'stop',
        seconds: stop.pause,
        fromX: stop.x,
        fromZ: stop.z,
        toX: stop.x,
        toZ: stop.z,
        facing: stop.facing * TO_RAD,
        busy: stop.busy,
      });
    }
    const next = stops[(i + 1) % stops.length] ?? stop;
    const length = Math.hypot(next.x - stop.x, next.z - stop.z);
    if (length > 1e-3) {
      out.push({
        kind: 'walk',
        seconds: length / def.pace,
        fromX: stop.x,
        fromZ: stop.z,
        toX: next.x,
        toZ: next.z,
        facing: Math.atan2(next.x - stop.x, next.z - stop.z),
        busy: false,
      });
    }
  });
  return out;
}

/** The loop's whole length in seconds. */
export function roundsLength(plan: readonly Segment[]): number {
  return plan.reduce((sum, segment) => sum + segment.seconds, 0);
}

/** The pose `seconds` into the loop, wrapping round. */
export function roundsPose(plan: readonly Segment[], pace: number, seconds: number): RoundsPose {
  const total = roundsLength(plan);
  const first = plan[0];
  if (first === undefined || total <= 0) {
    return { x: 0, z: 0, facing: 0, speed: 0, busy: false };
  }
  let t = ((seconds % total) + total) % total;
  for (const segment of plan) {
    if (t <= segment.seconds) {
      const k = segment.seconds <= 0 ? 1 : t / segment.seconds;
      return {
        x: segment.fromX + (segment.toX - segment.fromX) * k,
        z: segment.fromZ + (segment.toZ - segment.fromZ) * k,
        facing: segment.facing,
        speed: segment.kind === 'walk' ? pace : 0,
        busy: segment.busy,
      };
    }
    t -= segment.seconds;
  }
  return {
    x: first.fromX,
    z: first.fromZ,
    facing: first.facing,
    speed: 0,
    busy: first.busy,
  };
}
