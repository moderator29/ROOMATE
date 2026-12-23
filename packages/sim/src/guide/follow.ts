/**
 * Following a route: how far along it the player is, whether they have left
 * it, and whether they are there.
 *
 * Leaving takes time as well as distance. A raccoon who steps round a bench
 * has not changed his mind, and a guide that shouted about it would be
 * switched off. Pure: seconds come in from the caller's clock.
 */

import { GUIDE_CALL, GUIDE_FOLLOW } from '@roomate/content';
import { apartM, type GuidePoint } from './area.js';
import type { GuideRoute, GuideStep } from './turns.js';

export type FollowStatus = 'following' | 'left' | 'arrived';

export interface Following {
  readonly status: FollowStatus;
  /** Metres along the route of the nearest point on it. */
  readonly along: number;
  readonly offM: number;
  /** Seconds spent off it so far. */
  readonly offFor: number;
  readonly leftM: number;
}

export function startFollowing(route: GuideRoute): Following {
  return { status: 'following', along: 0, offM: 0, offFor: 0, leftM: route.metres };
}

interface Fall {
  readonly along: number;
  readonly off: number;
}

function nearestOn(route: GuideRoute, at: GuidePoint, from: number, to: number): Fall | null {
  let walked = 0;
  let best: Fall | null = null;
  for (let k = 1; k < route.points.length; k += 1) {
    const a = route.points[k - 1];
    const b = route.points[k];
    if (a === undefined || b === undefined) continue;
    const span = apartM(a, b);
    if (span > 0 && walked + span >= from && walked <= to) {
      const raw = ((at.x - a.x) * (b.x - a.x) + (at.z - a.z) * (b.z - a.z)) / span;
      const t = Math.min(Math.min(span, to - walked), Math.max(Math.max(0, from - walked), raw));
      const off = apartM(at, {
        x: a.x + ((b.x - a.x) * t) / span,
        z: a.z + ((b.z - a.z) * t) / span,
      });
      if (best === null || off < best.off) best = { along: walked + t, off };
    }
    walked += span;
  }
  return best;
}

/**
 * The player has moved: where that puts them on the route. Nobody arrives
 * `rolling`: a car that goes by its bay has gone by it, and is off the way.
 */
export function follow(
  route: GuideRoute,
  held: Following,
  at: GuidePoint,
  seconds: number,
  rolling = false,
): Following {
  if (held.status !== 'following') return held;
  const feel = GUIDE_FOLLOW[route.kind];
  /* Look near where they were first: a route that doubles back must not skip its own middle. */
  const near = nearestOn(route, at, held.along - GUIDE_FOLLOW.behindM, held.along + feel.aheadM);
  if (near === null) return { ...held, status: 'arrived', leftM: 0 };
  const end = route.points[route.points.length - 1];
  const toEnd = end === undefined ? 0 : apartM(at, end);
  /* Past the end the way has run out, and what is left is the way back to it. */
  const leftM = Math.max(route.metres - near.along, toEnd);
  if (!rolling && toEnd <= feel.arriveM && leftM <= feel.arriveM * 2) {
    return { status: 'arrived', along: near.along, offM: near.off, offFor: 0, leftM: 0 };
  }
  const offFor = near.off > feel.offM ? held.offFor + Math.max(0, seconds) : 0;
  return {
    status: offFor >= feel.offSeconds ? 'left' : 'following',
    /* While off it, hold the place they left at, so the count down does not run on. */
    along: near.off > feel.offM ? held.along : near.along,
    offM: near.off,
    offFor,
    leftM: near.off > feel.offM ? held.leftM : leftM,
  };
}

export type TurnCall = 'later' | 'soon' | 'here';

/** Whether a turn this far off is worth saying yet to a driver going this fast, and whether it is now. */
export function turnCall(inM: number, speedMps: number): TurnCall {
  const within = ({ seconds, leastM, mostM }: (typeof GUIDE_CALL)[keyof typeof GUIDE_CALL]) =>
    inM <= Math.min(mostM, Math.max(leastM, Math.abs(speedMps) * seconds));
  if (within(GUIDE_CALL.here)) return 'here';
  return within(GUIDE_CALL.soon) ? 'soon' : 'later';
}

/** The next thing to say, and how far off it is. */
export function nextStep(
  steps: readonly GuideStep[],
  along: number,
): { readonly step: GuideStep; readonly inM: number } | null {
  const step = steps.find((candidate) => candidate.along > along + 0.5) ?? steps[steps.length - 1];
  return step === undefined ? null : { step, inM: Math.max(0, step.along - along) };
}
