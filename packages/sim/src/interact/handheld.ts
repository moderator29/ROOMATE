/**
 * How an everyday action goes: the roll, and what it does to the result.
 *
 * `resolveInteraction` says whether he may and what the action is worth;
 * this decides, with the seeded RNG, which way it went (`HANDHELD_FLOWS`):
 * the drink that goes down, or the one that comes back. Pure: state in,
 * state out, the RNG handed back advanced.
 */

import {
  HANDHELD_CUES,
  HANDHELD_FLOWS,
  clipMinutes,
  eased,
  type EverydayClip,
  type HandheldOutcome,
  type NeedKey,
} from '@roomate/content';
import { nextRandom, type RngState } from '../core/rng.js';
import type { InteractionEffects } from './interact.js';

export interface HandheldRoll {
  readonly rng: RngState;
  /** Null when the interaction has no everyday thing in it: nothing was rolled. */
  readonly outcome: HandheldOutcome | null;
}

/** Rolls how this interaction goes. An interaction with no flow leaves the RNG untouched. */
export function rollHandheld(rng: RngState, interactionId: string): HandheldRoll {
  const flow = HANDHELD_FLOWS[interactionId];
  const total = (flow?.outcomes ?? []).reduce((sum, o) => sum + Math.max(0, o.weight), 0);
  if (flow === undefined || total <= 0) return { rng, outcome: null };
  const roll = nextRandom(rng);
  let left = roll.value * total;
  for (const outcome of flow.outcomes) {
    left -= Math.max(0, outcome.weight);
    if (left < 0) return { rng: roll.state, outcome };
  }
  return { rng: roll.state, outcome: flow.outcomes[flow.outcomes.length - 1] ?? null };
}

/**
 * The interaction's effects as this outcome leaves them: its need changes
 * and its mess on top of the interaction's own, and lasting as long as its
 * clip takes to play, so the body and the timer finish together.
 */
export function withHandheldOutcome(
  effects: InteractionEffects,
  outcome: HandheldOutcome,
): InteractionEffects {
  const needDeltas: Partial<Record<NeedKey, number>> = { ...effects.needDeltas };
  for (const [key, delta] of Object.entries(outcome.needDeltas ?? {}) as [NeedKey, number][]) {
    needDeltas[key] = (needDeltas[key] ?? 0) + delta;
  }
  return {
    ...effects,
    needDeltas,
    cleanlinessDelta: effects.cleanlinessDelta + (outcome.cleanlinessDelta ?? 0),
    durationMinutes: clipMinutes(outcome.clip),
  };
}

/** How much of the thing is left when a clip has played: a drink's level, 0 to 1. */
export function levelAfter(clip: EverydayClip): number {
  return eased(HANDHELD_CUES[clip]?.level, Number.POSITIVE_INFINITY, 1);
}
