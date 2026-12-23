/**
 * Rest is paid by the hour, not on waking: the bar fills while he lies there,
 * and nobody grows more tired, or complains of it, in the middle of his sleep.
 */

import type { NeedKey } from '@roomate/content';
import { applyNeedDeltas, partialNeedDeltas, type Needs } from './needs.js';

/** What of an action is under way: how long it is, and how much is left. */
export interface RestUnderWay {
  readonly verb: string;
  readonly needDeltas: Partial<Record<NeedKey, number>>;
  readonly totalMinutes: number;
  readonly remainingMinutes: number;
}

/** Actions paid as they go. Every other one is paid when it is finished. */
export function paidByTheHour(verb: string): boolean {
  return verb === 'sleep' || verb === 'nap';
}

/** His needs after `minutes` more of this rest; never more than what is left of it. */
export function stepRest(needs: Needs, rest: RestUnderWay, minutes: number): Needs {
  if (!paidByTheHour(rest.verb)) return needs;
  const passed = Math.min(Math.max(0, minutes), Math.max(0, rest.remainingMinutes));
  return applyNeedDeltas(
    needs,
    partialNeedDeltas(rest.needDeltas, passed / Math.max(1, rest.totalMinutes)),
  );
}
