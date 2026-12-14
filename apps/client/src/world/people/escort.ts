/**
 * A member of staff leading the player somewhere (IDEAS.md R-23).
 *
 * Pure, one step at a time, so a test can walk it frame by frame:
 *
 * - **fetch**: leave the loop, walk the route backwards from its nearest
 *   point, and come to a stop a pace short of the player;
 * - **lead**: walk the route forwards at the escort's pace, and stand and
 *   wait, facing the player, whenever they fall more than `waitBeyond`
 *   behind;
 * - **arrived**: stand at the end of the route, beside the place, facing the
 *   player, until nobody needs leading;
 * - **return**: walk the rest of the route and back to where the loop left
 *   off, then carry on with the loop.
 *
 * Every leg is a straight line between route points the content proves
 * clear, so an escort never walks through the furniture to get to you.
 */

export interface Point {
  readonly x: number;
  readonly z: number;
}

export type EscortPhase = 'rounds' | 'fetch' | 'lead' | 'arrived' | 'return';

export interface EscortState {
  readonly phase: EscortPhase;
  readonly leg: number;
  readonly path?: readonly Point[];
}

export interface EscortPose {
  readonly x: number;
  readonly z: number;
  /** Radians, 0 is +Z. */
  readonly facing: number;
  readonly speed: number;
  readonly busy: boolean;
}

export interface EscortInput {
  readonly at: EscortPose;
  /** Null once nobody needs leading. */
  readonly player: Point | null;
  readonly route: readonly Point[];
  /** Where the loop left off, which is where `return` ends. */
  readonly home: EscortPose;
  readonly pace: number;
  readonly waitBeyond: number;
  readonly dt: number;
}

/** How close counts as there, in metres. */
const REACHED = 0.08;
/** The escort stops this far short of the player when fetching them. */
const FETCH_STOP = 1.0;

const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.z - b.z);
const facingTo = (from: Point, to: Point, otherwise: number): number =>
  distance(from, to) < 1e-6 ? otherwise : Math.atan2(to.x - from.x, to.z - from.z);

function nearestIndex(route: readonly Point[], at: Point): number {
  let best = 0;
  route.forEach((point, i) => {
    if (distance(point, at) < distance(route[best] ?? point, at)) best = i;
  });
  return best;
}

/** One step towards `target`, stopping `short` of it. */
function walk(
  at: EscortPose,
  target: Point,
  pace: number,
  dt: number,
  short = 0,
): { pose: EscortPose; reached: boolean } {
  const gap = distance(at, target) - short;
  const facing = facingTo(at, target, at.facing);
  if (gap <= REACHED) return { pose: { ...at, speed: 0, busy: false, facing }, reached: true };
  const step = Math.min(gap, pace * dt);
  const k = step / distance(at, target);
  return {
    pose: {
      x: at.x + (target.x - at.x) * k,
      z: at.z + (target.z - at.z) * k,
      facing,
      speed: pace,
      busy: false,
    },
    reached: step >= gap - 1e-9,
  };
}

function returning(input: EscortInput): EscortState {
  const { route, at } = input;
  const from = route.length === 0 ? 0 : nearestIndex(route, at);
  return { phase: 'return', leg: 0, path: [...route.slice(from), input.home] };
}

/** One frame of an escort. Returns the next state and where they are. */
export function escortStep(
  state: EscortState,
  input: EscortInput,
): { state: EscortState; pose: EscortPose } {
  const { at, player, route, pace, dt } = input;

  if (state.phase === 'rounds') {
    if (player === null || route.length === 0) return { state, pose: input.home };
    const from = nearestIndex(route, at);
    const path = route.slice(0, from + 1).reverse();
    return escortStep({ phase: 'fetch', leg: 0, path }, input);
  }

  if (player === null && state.phase !== 'return') {
    return escortStep(returning(input), input);
  }

  if (state.phase === 'fetch' && player !== null) {
    const path = state.path ?? [];
    const target = path[state.leg];
    if (target !== undefined) {
      const step = walk(at, target, pace, dt);
      return { state: step.reached ? { ...state, leg: state.leg + 1 } : state, pose: step.pose };
    }
    const step = walk(at, player, pace, dt, FETCH_STOP);
    if (!step.reached) return { state, pose: step.pose };
    return { state: { phase: 'lead', leg: 0 }, pose: step.pose };
  }

  if (state.phase === 'lead' && player !== null) {
    if (distance(at, player) > input.waitBeyond) {
      return {
        state,
        pose: { ...at, speed: 0, busy: false, facing: facingTo(at, player, at.facing) },
      };
    }
    const target = route[state.leg];
    if (target === undefined) return escortStep({ phase: 'arrived', leg: 0 }, input);
    const step = walk(at, target, pace, dt);
    const leg = step.reached ? state.leg + 1 : state.leg;
    return {
      state: leg >= route.length ? { phase: 'arrived', leg: 0 } : { ...state, leg },
      pose: step.pose,
    };
  }

  if (state.phase === 'arrived' && player !== null) {
    return {
      state,
      pose: { ...at, speed: 0, busy: false, facing: facingTo(at, player, at.facing) },
    };
  }

  /* Return: the rest of the route, then back to where the loop left off. */
  const path = state.path ?? [input.home];
  const target = path[state.leg];
  if (target === undefined) return { state: { phase: 'rounds', leg: 0 }, pose: input.home };
  const step = walk(at, target, pace, dt);
  return { state: step.reached ? { ...state, leg: state.leg + 1 } : state, pose: step.pose };
}
