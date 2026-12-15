/**
 * The face a raccoon wears when nothing in particular has asked for one,
 * read off his needs and his mood. Pure: the tuning is in
 * `packages/content/src/face/state.ts`.
 */

import { FACE_CUES, FACE_FROM_MOOD, FACE_FROM_NEEDS, type Expression } from '@roomate/content';
import type { Needs } from '../needs/needs.js';
import type { Agent, Mess, Mood } from '../ai/types.js';

export function expressionFromState(needs: Needs, mood: Mood): Expression {
  for (const rule of FACE_FROM_NEEDS) {
    if (needs[rule.need] <= rule.below) return rule.expression;
  }
  for (const band of FACE_FROM_MOOD) {
    if (mood.valence >= band.from) return band.expression;
  }
  return 'neutral';
}

/**
 * The faces a moment puts on a raccoon, ahead of his needs and mood:
 * startled when something has just been done to him (a fresh grievance),
 * guilty when he is caught near the mess he left with someone watching.
 * Null when nothing is happening, so his clip's own face plays.
 */
export function cueExpression(cues: {
  readonly startled: boolean;
  readonly caught: boolean;
}): Expression | null {
  if (cues.startled) return 'surprised';
  if (cues.caught) return 'guilty';
  return null;
}

/** Whether another raccoon is near him while a mess he made is still out. */
export function caughtOut(
  agents: readonly Agent[],
  messes: readonly Mess[],
  id: string,
  others: readonly { readonly x: number; readonly z: number }[] = [],
): boolean {
  if (!messes.some((mess) => mess.byId === id)) return false;
  const me = agents.find((agent) => agent.id === id);
  if (me === undefined) return false;
  const near = (x: number, z: number): boolean =>
    Math.hypot(x - me.mover.x, z - me.mover.z) <= FACE_CUES.caughtMetres;
  return (
    agents.some((agent) => agent.id !== id && near(agent.mover.x, agent.mover.z)) ||
    others.some((spot) => near(spot.x, spot.z))
  );
}
