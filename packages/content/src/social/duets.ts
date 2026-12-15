/**
 * Two raccoons doing something together: the kinds, and how each is staged.
 *
 * The rules that pick and plan a duet are pure and live in
 * `packages/sim/src/social/duet.ts`; this is the tuning. Metres and seconds.
 */

import type { CharacterClip } from '../clips/authored.js';
import type { Expression } from '../face/expressions.js';
import type { PairApproachId } from '../interactions.js';
import type { ResponseTone } from '../temperament.js';

export const DUET_KINDS = ['chat', 'argue', 'high-five', 'hug', 'hand-over', 'caught'] as const;
export type DuetKind = (typeof DUET_KINDS)[number];

/** One side's part in one beat of a duet. */
export interface DuetPart {
  readonly clip: CharacterClip | null;
  /** Null lets the clip wear its own face (`CLIP_FACES`), beat by beat. */
  readonly expression: Expression | null;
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

const part = (clip: CharacterClip | null, expression: Expression | null): DuetPart => ({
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
      { at: 0, lead: part('high-five', 'happy'), other: part('high-five-left', 'happy') },
      { at: 2.2, lead: part('cheer', 'happy'), other: part('laugh', 'happy') },
    ],
  },
  hug: {
    spacingM: 0.58,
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
  /*
   * The kitchen thief. The one who walks in does a double take; the thief
   * freezes on his snap, hides it behind his back, takes a very important
   * phone call, and shrugs. The holds are the joke: each beat lasts long
   * enough to read before the next one lands.
   */
  caught: {
    spacingM: 1.4,
    seconds: 9.4,
    beats: [
      { at: 0, lead: part(null, 'guilty'), other: part('double-take', null) },
      { at: 1.05, lead: part('caught-freeze', 'surprised'), other: part('double-take', null) },
      { at: 2.7, lead: part('hide-behind-back', 'guilty'), other: part('hands-hips', 'angry') },
      { at: 4.6, lead: part('fake-call', 'smug'), other: part('argue-point', 'angry') },
      { at: 7.0, lead: part('shrug', 'smug'), other: part('facepalm', null) },
    ],
  },
};

/**
 * Which duet a pair interaction plays, by what was tried and how it landed
 * (`PairApproachId` and `ResponseTone`). Where there are two, the seeded
 * dice in `chooseDuet` pick; a list of one is a sure thing.
 */
export const DUET_FOR_TONE: Readonly<
  Record<PairApproachId, Readonly<Record<ResponseTone, readonly DuetKind[]>>>
> = {
  greet: {
    sharp: ['argue'],
    flat: ['chat'],
    wry: ['chat'],
    warm: ['chat', 'high-five'],
    delighted: ['hug', 'high-five'],
  },
  favour: {
    sharp: ['argue'],
    flat: ['chat'],
    wry: ['hand-over'],
    warm: ['hand-over'],
    delighted: ['hand-over', 'hug'],
  },
  gift: {
    sharp: ['chat'],
    flat: ['hand-over'],
    wry: ['hand-over'],
    warm: ['hand-over'],
    delighted: ['hand-over'],
  },
  prank: {
    sharp: ['argue', 'caught'],
    flat: ['argue'],
    wry: ['chat'],
    warm: ['high-five'],
    delighted: ['high-five', 'hug'],
  },
};

/** How the two walk into place before a duet starts. */
export const DUET_FEEL = {
  /** Seconds to close half the distance to their marks. */
  settleSeconds: 0.35,
  /** Seconds to turn half way to face each other. */
  turnSeconds: 0.12,
} as const;
