/**
 * Where somebody walking the mall is, at a given second.
 *
 * The street's rounds (`people/rounds.ts`) in three dimensions: a loop of
 * points, each leg walked at the person's pace, or ridden standing still on
 * an escalator's steps at the escalator's speed, with stops where they look
 * in a window. The loop has a fixed length in seconds, so a time is enough
 * to place them: no state, and the same second gives the same pose on every
 * frame and every device.
 */

export interface RoutePoint {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Seconds stood here before going on. */
  readonly pause?: number;
  /** Radians, 0 is +z: the way they face while stopped here. */
  readonly facing?: number;
  /** The leg from here to the next point is ridden, not walked. */
  readonly ride?: boolean;
}

interface Segment {
  readonly kind: 'walk' | 'ride' | 'stop';
  readonly seconds: number;
  readonly x0: number;
  readonly y0: number;
  readonly z0: number;
  readonly x1: number;
  readonly y1: number;
  readonly z1: number;
  readonly facing: number;
}

export interface RoutePlan {
  readonly segments: readonly Segment[];
  readonly seconds: number;
  readonly pace: number;
}

/** A pose, written in place each frame. */
export interface RoutePose {
  x: number;
  y: number;
  z: number;
  facing: number;
  /** Metres a second of walking, for the walk cycle: nought on a step or stopped. */
  speed: number;
  /** Standing on a moving step. */
  riding: boolean;
}

/** Lay the loop out as timed segments, once. */
export function routePlan(
  points: readonly RoutePoint[],
  pace: number,
  rideSpeed: number,
): RoutePlan {
  const segments: Segment[] = [];
  let heading = 0;
  points.forEach((point, i) => {
    const next = points[(i + 1) % points.length] ?? point;
    const dx = next.x - point.x;
    const dz = next.z - point.z;
    const flat = Math.hypot(dx, dz);
    if (flat > 1e-3) heading = Math.atan2(dx, dz);
    if (point.pause !== undefined && point.pause > 0) {
      segments.push({
        kind: 'stop',
        seconds: point.pause,
        x0: point.x,
        y0: point.y,
        z0: point.z,
        x1: point.x,
        y1: point.y,
        z1: point.z,
        facing: point.facing ?? heading,
      });
    }
    const length = Math.hypot(flat, next.y - point.y);
    if (length < 1e-3) return;
    const ride = point.ride === true;
    segments.push({
      kind: ride ? 'ride' : 'walk',
      seconds: length / (ride ? rideSpeed : pace),
      x0: point.x,
      y0: point.y,
      z0: point.z,
      x1: next.x,
      y1: next.y,
      z1: next.z,
      facing: heading,
    });
  });
  return { segments, seconds: segments.reduce((sum, s) => sum + s.seconds, 0), pace };
}

/** Write the pose `seconds` into the loop, wrapping round, into `out`. */
export function routePose(plan: RoutePlan, seconds: number, out: RoutePose): void {
  const total = plan.seconds;
  if (total <= 0 || plan.segments.length === 0) return;
  let t = ((seconds % total) + total) % total;
  for (const s of plan.segments) {
    if (t <= s.seconds) {
      const k = s.seconds <= 0 ? 1 : t / s.seconds;
      out.x = s.x0 + (s.x1 - s.x0) * k;
      out.y = s.y0 + (s.y1 - s.y0) * k;
      out.z = s.z0 + (s.z1 - s.z0) * k;
      out.facing = s.facing;
      out.speed = s.kind === 'walk' ? plan.pace : 0;
      out.riding = s.kind === 'ride';
      return;
    }
    t -= s.seconds;
  }
}
