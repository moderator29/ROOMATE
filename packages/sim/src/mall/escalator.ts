/**
 * Where every step of an escalator is, as a pure function of sim time.
 *
 * A step is placed by its horizontal distance `u` from the bottom comb
 * plate. The path is level for the landing steps, curves into the incline,
 * climbs, and curves level again for the top landing; a tread is always
 * level. Steps are spaced one tread apart along the plan, so on the flats
 * they lie edge to edge and on the incline each sits one riser above the
 * last. A step that reaches a comb plate goes under it and comes back out
 * of the other one: the return run is inside the truss and never seen.
 *
 * `docs/design/MALL.md` §4.
 */

import { ESCALATOR } from '@roomate/content';

/** The geometry of one escalator, derived from its rise. */
export interface EscalatorPath {
  /** Comb plate to comb plate, on plan. */
  readonly run: number;
  /** Floor to floor. */
  readonly rise: number;
  /** Where the incline starts, on plan, from the bottom comb plate. */
  readonly inclineFrom: number;
  /** Where it ends. */
  readonly inclineTo: number;
  /** Rise over run on the incline. */
  readonly slope: number;
  /** Half the length of each curve between flat and incline, on plan. */
  readonly curve: number;
  /** How many steps are on show, and the spacing that tiles them exactly. */
  readonly steps: number;
  readonly pitch: number;
}

export function escalatorPath(rise: number): EscalatorPath {
  const slope = Math.tan((ESCALATOR.inclineDeg * Math.PI) / 180);
  const flat = ESCALATOR.flatSteps * ESCALATOR.stepDepth;
  const climb = rise / slope;
  const run = flat * 2 + climb;
  const steps = Math.max(1, Math.round(run / ESCALATOR.stepDepth));
  return {
    run,
    rise,
    inclineFrom: flat,
    inclineTo: flat + climb,
    slope,
    curve: Math.min(0.6, flat / 2),
    steps,
    pitch: run / steps,
  };
}

/** Height of the tread above the bottom landing at `u` along the plan. Smooth through both curves. */
export function escalatorHeight(path: EscalatorPath, u: number): number {
  const { inclineFrom: a, inclineTo: b, slope: m, curve: w, rise } = path;
  if (u <= a - w) return 0;
  if (u < a + w) return (m * (u - a + w) ** 2) / (4 * w);
  if (u <= b - w) return m * (u - a);
  if (u < b + w) return rise - (m * (b + w - u) ** 2) / (4 * w);
  return rise;
}

/**
 * Where step `index` is along the plan at `seconds`. Up escalators carry
 * steps away from the bottom plate; down ones towards it. Steps move at the
 * rated speed along the incline, which is what a rider feels.
 */
export function escalatorStepU(
  path: EscalatorPath,
  index: number,
  seconds: number,
  direction: 'up' | 'down',
): number {
  const along = ESCALATOR.speed * Math.cos(Math.atan(path.slope)) * seconds;
  const travelled = direction === 'up' ? along : -along;
  const raw = (index * path.pitch + travelled) % path.run;
  return raw < 0 ? raw + path.run : raw;
}

/** How far the handrail's surface has moved, for its pattern to follow the steps. */
export function handrailTravel(seconds: number, direction: 'up' | 'down'): number {
  const along = ESCALATOR.speed * seconds;
  return direction === 'up' ? along : -along;
}
