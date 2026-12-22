/**
 * Is one measured frame within its place's budget? Pure, so `perf:frame
 * --check` can fail a branch on it.
 *
 * Judged on the middle frame, not the average: a bus or a crowd going past
 * for a second is the street, not the change being checked.
 */

import {
  SCENE_BUDGETS,
  type DeviceTier,
  type SceneKind,
} from '../../packages/content/src/perf/budgets.ts';
import type { Spread } from './frameProfile.ts';

export interface CheckedFrame {
  readonly tier: DeviceTier;
  /** False when the place was still arriving, so its numbers mean nothing. */
  readonly steady: boolean;
  readonly callSpread: Spread;
  readonly triangleSpread: Spread;
}

/** What is wrong with it, in words; nothing when it is within budget. */
export function overBudget(frame: CheckedFrame, kind: SceneKind): readonly string[] {
  if (!frame.steady) return ['it never stopped arriving, so it could not be checked: run it again'];
  const budget = SCENE_BUDGETS[frame.tier][kind];
  const over: string[] = [];
  const judge = (what: string, value: number, limit: number): void => {
    if (value > limit) over.push(`${value} ${what}, ${value - limit} over the ${limit} allowed`);
  };
  judge('draw calls', frame.callSpread.middle, budget.drawCalls);
  judge('triangles', frame.triangleSpread.middle, budget.triangles);
  return over;
}
