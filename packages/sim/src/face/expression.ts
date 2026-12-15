/**
 * The face a raccoon wears when nothing in particular has asked for one,
 * read off his needs and his mood. Pure: the tuning is in
 * `packages/content/src/face/state.ts`.
 */

import { FACE_FROM_MOOD, FACE_FROM_NEEDS, type Expression } from '@roomate/content';
import type { Needs } from '../needs/needs.js';
import type { Mood } from '../ai/types.js';

export function expressionFromState(needs: Needs, mood: Mood): Expression {
  for (const rule of FACE_FROM_NEEDS) {
    if (needs[rule.need] <= rule.below) return rule.expression;
  }
  for (const band of FACE_FROM_MOOD) {
    if (mood.valence >= band.from) return band.expression;
  }
  return 'neutral';
}
