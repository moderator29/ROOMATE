/**
 * Where his prints fall: every step of a route, left and right, and which of
 * them show from where he is. Pure numbers; `GuideTrail.tsx` draws them.
 */

import { GUIDE_CHEVRONS, GUIDE_PRINTS } from '@roomate/content';
import type { GuidePoint, GuideRoute } from '@roomate/sim';

export interface Footfall {
  /** Metres along the route. */
  readonly along: number;
  readonly x: number;
  readonly z: number;
  /** Radians about y the print points along. */
  readonly facing: number;
}

/** Marks at an even spacing down a route, set off to each side in turn. */
function marksDown(
  points: readonly GuidePoint[],
  from: number,
  every: number,
  side: number,
  turnOut: number,
): readonly Footfall[] {
  const marks: Footfall[] = [];
  let walked = 0;
  let due = from;
  for (let k = 1; k < points.length; k += 1) {
    const a = points[k - 1];
    const b = points[k];
    if (a === undefined || b === undefined) continue;
    const span = Math.hypot(b.x - a.x, b.z - a.z);
    if (span === 0) continue;
    const dir = { x: (b.x - a.x) / span, z: (b.z - a.z) / span };
    for (; due <= walked + span; due += every) {
      const hand = marks.length % 2 === 0 ? 1 : -1;
      const t = due - walked;
      marks.push({
        along: due,
        x: a.x + dir.x * t - dir.z * side * hand,
        z: a.z + dir.z * t + dir.x * side * hand,
        facing: Math.atan2(dir.x, dir.z) - turnOut * hand,
      });
    }
    walked += span;
  }
  return marks;
}

export function footfallsOf(route: GuideRoute): readonly Footfall[] {
  if (route.kind === 'drive') {
    const { startM, everyM } = GUIDE_CHEVRONS;
    return marksDown(route.points, startM, everyM, 0, 0);
  }
  const { stepM, sideM, toeOutRad } = GUIDE_PRINTS;
  return marksDown(route.points, stepM * 0.5, stepM, sideM, toeOutRad);
}

export interface ShownPrint {
  readonly fall: Footfall;
  /** 0 to 1. */
  readonly strength: number;
  /** The one his foot comes to next. */
  readonly next: boolean;
}

const smooth = (t: number): number => {
  const held = Math.min(1, Math.max(0, t));
  return held * held * (3 - 2 * held);
};

/**
 * The prints that show with him `along` the way: a few steps in front, the
 * farthest faintest and coming up as he walks, and a few behind going. None
 * past `holdAt`, a kerb where the figure is red.
 */
export function printsShown(
  falls: readonly Footfall[],
  along: number,
  holdAt: number = Number.POSITIVE_INFINITY,
): readonly ShownPrint[] {
  const { stepM, ahead, behind, nearest, farthest, nextFrom } = GUIDE_PRINTS;
  const shown: ShownPrint[] = [];
  let found = false;
  for (const fall of falls) {
    const steps = (fall.along - along) / stepM;
    if (steps < -behind) continue;
    if (steps > ahead || fall.along > holdAt) break;
    const strength =
      steps < 0
        ? nearest * smooth(1 + steps / behind)
        : (nearest + ((farthest - nearest) * steps) / ahead) * smooth((ahead - steps) / 1.5);
    const next: boolean = !found && steps >= nextFrom;
    found ||= next;
    shown.push({ fall, strength, next });
  }
  return shown;
}

/** The chevrons down the lane: from a little ahead of the car, fading at both ends. */
export function chevronsShown(falls: readonly Footfall[], along: number): readonly ShownPrint[] {
  const { startM, aheadM, easeM } = GUIDE_CHEVRONS;
  return falls.flatMap((fall) => {
    const metres = fall.along - along;
    if (metres < startM * 0.5 || metres > aheadM) return [];
    const strength = smooth((metres - startM * 0.5) / startM) * smooth((aheadM - metres) / easeM);
    return [{ fall, strength, next: false }];
  });
}
