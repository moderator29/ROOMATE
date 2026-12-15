/**
 * Which face a raccoon wears when nobody has asked for one: read off his
 * needs and his mood by `expressionFromState` in `packages/sim`.
 *
 * Needs are 0 to 100, higher is better; mood is -100 to +100. The first rule
 * that holds wins, so the order is the priority: a raccoon falling asleep
 * looks sleepy before he looks hungry.
 */

import type { NeedKey } from '../needs.js';
import type { Expression } from './expressions.js';

export interface FaceNeedRule {
  readonly need: NeedKey;
  /** At or below this, the rule holds. */
  readonly below: number;
  readonly expression: Expression;
}

export const FACE_FROM_NEEDS: readonly FaceNeedRule[] = [
  { need: 'energy', below: 8, expression: 'asleep' },
  { need: 'energy', below: 22, expression: 'sleepy' },
  { need: 'hunger', below: 22, expression: 'hungry' },
  { need: 'sanity', below: 18, expression: 'frustrated' },
  { need: 'hygiene', below: 15, expression: 'embarrassed' },
  { need: 'social', below: 15, expression: 'sad' },
];

/** Mood bands, checked after the needs: at or above `from`, this face. */
export const FACE_FROM_MOOD: readonly { readonly from: number; readonly expression: Expression }[] =
  [
    { from: 45, expression: 'happy' },
    { from: 15, expression: 'smug' },
    { from: -20, expression: 'neutral' },
    { from: -55, expression: 'sad' },
    { from: -101, expression: 'angry' },
  ];

/** Faces a moment puts on a raccoon (`cueExpression` in `packages/sim`). */
export const FACE_CUES = {
  /** Seconds a fresh grievance shows as surprise before his own face comes back. */
  surprisedSeconds: 1.4,
  /** Metres: somebody this close while his mess is still out has caught him. */
  caughtMetres: 3,
} as const;
