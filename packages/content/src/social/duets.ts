/**
 * Two raccoons doing something together: the kinds, and how each is staged.
 *
 * The rules that pick and plan a duet are pure and live in
 * `packages/sim/src/social/duet.ts`; this is the tuning. Metres and seconds.
 */

import type { CharacterClip } from '../clips/authored.js';
import type { Expression } from '../face/expressions.js';

export const DUET_KINDS = ['chat', 'argue', 'high-five', 'hug', 'hand-over', 'caught'] as const;
export type DuetKind = (typeof DUET_KINDS)[number];

/** One side's part in one beat of a duet. */
export interface DuetPart {
  readonly clip: CharacterClip | null;
  readonly expression: Expression;
}

/** One beat: from `at` seconds into the duet, until the next beat. */
export interface DuetBeat {
  readonly at: number;
  /** The raccoon who started it. */
  readonly lead: DuetPart;
  /** The one it was started with. */
  readonly other: DuetPart;
}

export interface DuetDef {
  /** Nose to nose distance the two stand apart, metres. */
  readonly spacingM: number;
  /** How long the whole thing lasts, seconds. */
  readonly seconds: number;
  readonly beats: readonly DuetBeat[];
}

const part = (clip: CharacterClip | null, expression: Expression): DuetPart => ({
  clip,
  expression,
});

export const DUETS: Readonly<Record<DuetKind, DuetDef>> = {
  chat: {
    spacingM: 1.05,
    seconds: 9,
    beats: [
      { at: 0, lead: part('talk', 'happy'), other: part('listen', 'neutral') },
      { at: 3, lead: part('listen', 'neutral'), other: part('talk', 'happy') },
      { at: 6, lead: part('laugh', 'happy'), other: part('laugh', 'happy') },
    ],
  },
  argue: {
    spacingM: 1.0,
    seconds: 9,
    beats: [
      { at: 0, lead: part('argue-point', 'angry'), other: part('hands-hips', 'frustrated') },
      { at: 3, lead: part('hands-hips', 'frustrated'), other: part('argue', 'angry') },
      { at: 6, lead: part('argue', 'angry'), other: part('eye-roll', 'frustrated') },
    ],
  },
  'high-five': {
    spacingM: 0.78,
    seconds: 3.2,
    beats: [
      { at: 0, lead: part('high-five', 'happy'), other: part('high-five', 'happy') },
      { at: 2.2, lead: part('cheer', 'happy'), other: part('laugh', 'happy') },
    ],
  },
  hug: {
    spacingM: 0.52,
    seconds: 4,
    beats: [{ at: 0, lead: part('hug', 'happy'), other: part('hug', 'happy') }],
  },
  'hand-over': {
    spacingM: 0.82,
    seconds: 3.4,
    beats: [
      { at: 0, lead: part('hand-over', 'smug'), other: part('receive', 'surprised') },
      { at: 2.2, lead: part(null, 'happy'), other: part('cheer', 'happy') },
    ],
  },
  caught: {
    spacingM: 1.4,
    seconds: 7,
    beats: [
      { at: 0, lead: part('caught-freeze', 'surprised'), other: part('hands-hips', 'angry') },
      { at: 1.6, lead: part('hide-behind-back', 'guilty'), other: part('argue-point', 'angry') },
      { at: 4.2, lead: part('shrug', 'smug'), other: part('facepalm', 'frustrated') },
    ],
  },
};
