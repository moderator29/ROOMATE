/**
 * What is in which paw, and when, for each everyday clip.
 *
 * A clip says what the body does; this says what the things do: when the
 * paw closes on the bottle, when the cap comes off, how the water falls
 * with each swallow, when a bite goes missing, which sound plays. The
 * client draws it from this table alone (`scene/handheld/`), so anybody
 * playing the clip (the player, a roommate, a film's actor) has the thing
 * in hand and uses it the same way.
 *
 * Times are seconds into the clip. A thing that is in no paw stands at a
 * **spot**: the place in front of him his own paw reaches to, worked out
 * from his own shoulder and arm (`REACH`), because the cast's arms are a
 * third of a metre and no two the same. The paw is put on the thing there
 * (the arm is solved to it) before `take` and at `release`, so the thing
 * never jumps into a paw that is somewhere else.
 */

import type { EverydayClip } from './names.js';
import type { HandheldPropId } from './props.js';
import type { PawVec } from './paw.js';

export type Paw = 'right' | 'left';

/** The sounds an everyday action makes: names from the client's own table (`audio/sounds.ts`). */
export type HandheldSound =
  | 'pickUp'
  | 'putDown'
  | 'latch'
  | 'glass'
  | 'tapOn'
  | 'tapOff'
  | 'splash'
  | 'scrub'
  | 'bin'
  | 'drip'
  | 'cloth'
  | 'pageTurn'
  | 'bookClose'
  | 'typing';
/** Where a thing stands when no paw has it: in front of that paw, or between the two. */
export type RestSpot = 'right' | 'left' | 'centre';

export interface HandheldCue {
  readonly prop: HandheldPropId;
  readonly paw: Paw;
  /** The paw closes on it. Left out, it is in the paw from the first frame. */
  readonly take?: number;
  /** The paw lets it go. Left out, it is in the paw to the last frame. */
  readonly release?: number;
  /**
   * Where it is before `take`: at a spot, on the thing listed first (a cap
   * on its bottle), or nowhere to be seen (a pocket, a cupboard).
   */
  readonly from?: RestSpot | 'on' | 'away';
  /** Where it goes at `release`. */
  readonly to?: RestSpot | 'on' | 'away';
  /**
   * Spans it stays at its spot with the paw on it: a pan steadied by its
   * handle. Each is from and to, seconds.
   */
  readonly steadied?: readonly (readonly [number, number])[];
  /**
   * Spans it is held out in front of his middle, upright, for the other paw
   * to work on: a bottle while its cap is unscrewed. His arms are short;
   * his paws meet only there.
   */
  readonly presented?: readonly (readonly [number, number])[];
  /**
   * When it slips out of the paw and falls: it tumbles to the floor at his
   * feet and lies there for the rest of the clip (`DROP`).
   */
  readonly dropped?: number;
  /**
   * Spans it is not kept level: from when it is at his lips to when it
   * leaves them, never before (it is full, and open). Tipped to a mouth, tipped out over a pan.
   */
  readonly tipped?: readonly (readonly [number, number])[];
  /** Turned this far about its own upright at its spot, degrees. */
  readonly spotTurn?: number;
  /** Moved from the spot by this, metres in his frame (+x his left, +z ahead). */
  readonly spotShift?: PawVec;
}

export interface Keyed {
  readonly at: number;
  readonly value: number;
}

export interface ClipCues {
  readonly props: readonly HandheldCue[];
  /** How full the drink is, 0 to 1, by time: steps down with each swallow. */
  readonly level?: readonly Keyed[];
  /** Moments the thing is at his lips: a swallow, a sip. */
  readonly lips?: readonly number[];
  /** When each bite is taken. */
  readonly bites?: readonly number[];
  /** The span the bottle's cap is off, or the paste is on the brush. */
  readonly open?: readonly [number, number];
  /** How done the food in the pan is, 0 raw to 1 cooked to 2 burnt, by time. */
  readonly cooked?: readonly Keyed[];
  /** Smoke off the pan, 0 to 1, by time. */
  readonly smoke?: readonly Keyed[];
  /** Lather on the paws or foam at the mouth, 0 to 1, by time. */
  readonly foam?: readonly Keyed[];
  /** Spans he blows across it: the steam leans away. Each is from and to, seconds. */
  readonly blow?: readonly (readonly [number, number])[];
  /** Water drops flying, as a spill or a shake: when each burst starts. */
  readonly splash?: readonly number[];
  readonly sounds?: readonly { readonly at: number; readonly sound: HandheldSound }[];
}

/**
 * Where a paw reaches to, from its own shoulder: a direction in his frame
 * for the right paw (the left is mirrored) and the share of his arm's
 * length it is from the shoulder. Low and forward: where a worktop would
 * be if worktops were built for raccoons.
 */
export const REACH = {
  direction: [0.16, -0.5, 0.85] as PawVec,
  share: 0.93,
  /**
   * Where his two paws meet, from the middle of his shoulders, in arm
   * lengths: down and ahead, at the full stretch of the shortest arms in
   * the cast, which is what it takes to clear the widest belly.
   */
  centre: [0, -0.3, 1.0] as PawVec,
  /** Seconds the arm takes to settle on a thing before `take`, and to leave it. */
  settleSeconds: 0.32,
  leaveSeconds: 0.28,
  /** Seconds a thing takes to come level, or to tip, in the paw. */
  tipSeconds: 0.3,
  /**
   * Around each moment a thing is at his lips his paw goes where his head
   * goes: this long either side of it, and this long to join in and let go.
   */
  lipsSeconds: 0.15,
  toLipsSeconds: 0.35,
} as const;

/** A thing dropped: how it falls, drifts ahead of him and tumbles until it lands. */
export const DROP = {
  gravity: 9.8,
  aheadPerSecond: 0.22,
  tumblePerSecond: 7.5,
} as const;

/**
 * Water thrown off a thing's open end. Each throw is a drop: metres a
 * second to the side, up and out the way the end points, then its radius
 * in metres. They fall as things fall and are gone in `seconds`.
 */
export const SPLASH = {
  seconds: 0.5,
  gravity: 9.8,
  colour: '#bfe3f7',
  throws: [
    [0.1, 1.1, 0.9, 0.008],
    [-0.25, 0.8, 1.2, 0.006],
    [0.3, 1.4, 0.6, 0.005],
    [-0.05, 0.5, 1.5, 0.007],
    [0.18, 0.9, 1.1, 0.004],
    [-0.32, 1.2, 0.8, 0.005],
    [0.02, 1.6, 0.4, 0.006],
  ],
} as const satisfies {
  seconds: number;
  gravity: number;
  colour: string;
  throws: readonly (readonly [number, number, number, number])[];
};

/** The value of a keyed track at a time: held between keys, the first before any. */
export function stepped(track: readonly Keyed[] | undefined, seconds: number, start = 0): number {
  let value = track?.[0]?.value ?? start;
  for (const key of track ?? []) if (seconds >= key.at) value = key.value;
  return value;
}

/** The same, eased from key to key. */
export function eased(track: readonly Keyed[] | undefined, seconds: number, start = 0): number {
  if (track === undefined || track.length === 0) return start;
  const first = track[0];
  if (first === undefined || seconds <= first.at) return first?.value ?? start;
  for (let i = 1; i < track.length; i += 1) {
    const a = track[i - 1];
    const b = track[i];
    if (a === undefined || b === undefined) continue;
    if (seconds <= b.at) {
      const u = (seconds - a.at) / Math.max(1e-6, b.at - a.at);
      return a.value + (b.value - a.value) * u * u * (3 - 2 * u);
    }
  }
  return track[track.length - 1]?.value ?? start;
}

/** How many bites are gone by a time. */
export function bitesBy(cues: ClipCues | undefined, seconds: number): number {
  return (cues?.bites ?? []).filter((at) => seconds >= at).length;
}

export const HANDHELD_CUES: Readonly<Partial<Record<EverydayClip, ClipCues>>> = {
  /*
   * A bottle of water. Reach 0.9, cap off at 2.3, the first long drink
   * 3.3 to 5.0 (three swallows), a breath, a short second drink 6.0 to
   * 6.9, cap on at 7.9, put back at 9.2.
   */
  'drink-bottle': {
    props: [
      {
        prop: 'water-bottle',
        paw: 'right',
        take: 0.9,
        release: 9.2,
        presented: [
          [1.75, 2.75],
          [7.55, 8.25],
        ],
        tipped: [
          [3.3, 5.0],
          [6.2, 6.85],
        ],
      },
      { prop: 'bottle-cap', paw: 'left', take: 2.3, release: 7.9, from: 'on', to: 'on' },
    ],
    open: [2.3, 7.9],
    lips: [3.7, 4.7, 6.8],
    /* Full until the first swallow; each swallow takes its share and then it waits. */
    level: [
      { at: 3.4, value: 1 },
      { at: 3.7, value: 0.86 },
      { at: 3.9, value: 0.86 },
      { at: 4.2, value: 0.72 },
      { at: 4.4, value: 0.72 },
      { at: 4.7, value: 0.58 },
      { at: 6.3, value: 0.58 },
      { at: 6.8, value: 0.46 },
    ],
    sounds: [
      { at: 0.9, sound: 'pickUp' },
      { at: 2.3, sound: 'latch' },
      { at: 7.9, sound: 'latch' },
      { at: 9.2, sound: 'putDown' },
    ],
  },
  /* The same drink, coughed back at 4.3: three bursts off the rim, a third of it on the floor. */
  'drink-bottle-splutter': {
    props: [
      {
        prop: 'water-bottle',
        paw: 'right',
        take: 0.9,
        release: 8.6,
        presented: [
          [1.75, 2.75],
          [6.75, 7.75],
        ],
        tipped: [[3.3, 4.3]],
      },
      { prop: 'bottle-cap', paw: 'left', take: 2.3, release: 7.4, from: 'on', to: 'on' },
    ],
    open: [2.3, 7.4],
    level: [
      { at: 3.4, value: 1 },
      { at: 3.7, value: 0.86 },
      { at: 3.9, value: 0.86 },
      { at: 4.2, value: 0.74 },
      { at: 4.3, value: 0.74 },
      { at: 4.45, value: 0.6 },
    ],
    splash: [4.32, 4.84, 5.38],
    sounds: [
      { at: 0.9, sound: 'pickUp' },
      { at: 2.3, sound: 'latch' },
      { at: 4.32, sound: 'splash' },
      { at: 4.84, sound: 'drip' },
      { at: 7.4, sound: 'latch' },
      { at: 8.6, sound: 'putDown' },
    ],
  },
  /* Read like a vintage to 4.05, one long drink 4.6 to 6.75, cap on at 9.5, back at 10.8. */
  'drink-bottle-grand': {
    props: [
      {
        prop: 'water-bottle',
        paw: 'right',
        take: 0.9,
        release: 10.8,
        presented: [
          [1.75, 4.05],
          [8.85, 9.85],
        ],
        tipped: [[4.6, 6.75]],
      },
      { prop: 'bottle-cap', paw: 'left', take: 2.3, release: 9.5, from: 'on', to: 'on' },
    ],
    open: [2.3, 9.5],
    level: [
      { at: 4.7, value: 1 },
      { at: 5.0, value: 0.86 },
      { at: 5.2, value: 0.86 },
      { at: 5.6, value: 0.7 },
      { at: 5.8, value: 0.7 },
      { at: 6.2, value: 0.55 },
      { at: 6.3, value: 0.55 },
      { at: 6.6, value: 0.44 },
    ],
    lips: [5.1, 5.7, 6.3],
    sounds: [
      { at: 0.9, sound: 'pickUp' },
      { at: 2.3, sound: 'latch' },
      { at: 9.5, sound: 'latch' },
      { at: 10.8, sound: 'putDown' },
    ],
  },
  /* Two looks first: taken 1.6, three quick gulps 3.7 to 4.7, frozen to 5.8, the level checked, back at 9.1. */
  'drink-bottle-nervy': {
    props: [
      {
        prop: 'water-bottle',
        paw: 'right',
        take: 1.6,
        release: 9.1,
        presented: [
          [2.35, 3.05],
          [6.35, 8.0],
        ],
        tipped: [[3.6, 4.65]],
      },
      { prop: 'bottle-cap', paw: 'left', take: 2.8, release: 7.7, from: 'on', to: 'on' },
    ],
    open: [2.8, 7.7],
    level: [
      { at: 3.7, value: 1 },
      { at: 3.85, value: 0.93 },
      { at: 4.05, value: 0.93 },
      { at: 4.25, value: 0.85 },
      { at: 4.45, value: 0.85 },
      { at: 4.65, value: 0.77 },
    ],
    lips: [3.85, 4.25, 4.6],
    sounds: [
      { at: 1.6, sound: 'pickUp' },
      { at: 2.8, sound: 'latch' },
      { at: 7.7, sound: 'latch' },
      { at: 9.1, sound: 'putDown' },
    ],
  },
  /* All of it, 3.4 to 6.2; the last drops shaken out to 7.5; looked into; the empty back at 11.05. */
  'drink-bottle-greedy': {
    props: [
      {
        prop: 'water-bottle',
        paw: 'right',
        take: 0.9,
        release: 11.05,
        presented: [
          [1.75, 2.75],
          [8.4, 10.05],
        ],
        tipped: [[3.3, 7.65]],
      },
      { prop: 'bottle-cap', paw: 'left', take: 2.3, release: 9.75, from: 'on', to: 'on' },
    ],
    open: [2.3, 9.75],
    level: [
      { at: 3.4, value: 1 },
      { at: 3.7, value: 0.84 },
      { at: 3.9, value: 0.84 },
      { at: 4.2, value: 0.66 },
      { at: 4.4, value: 0.66 },
      { at: 4.7, value: 0.48 },
      { at: 4.9, value: 0.48 },
      { at: 5.2, value: 0.3 },
      { at: 5.4, value: 0.3 },
      { at: 5.7, value: 0.14 },
      { at: 5.8, value: 0.14 },
      { at: 6.2, value: 0 },
    ],
    lips: [3.7, 4.7, 5.7],
    sounds: [
      { at: 0.9, sound: 'pickUp' },
      { at: 2.3, sound: 'latch' },
      { at: 9.75, sound: 'latch' },
      { at: 11.05, sound: 'putDown' },
    ],
  },
  /* A mug of tea: taken 0.9, blown on 2.5 to 4.1, sips at 5.0 and 7.2, down at 9.55. */
  'sip-mug': {
    props: [
      {
        prop: 'mug',
        paw: 'right',
        take: 0.9,
        release: 9.55,
        /* Held out in front to be blown across: clear of every chest and chin. */
        presented: [[2.2, 4.5]],
        tipped: [
          [5.0, 5.55],
          [7.2, 8.05],
        ],
      },
    ],
    level: [
      { at: 5.1, value: 1 },
      { at: 5.5, value: 0.92 },
      { at: 7.4, value: 0.92 },
      { at: 8.0, value: 0.76 },
    ],
    lips: [5.5, 8.0],
    /* Steam off it, leaning away under each breath (`blow`). */
    smoke: [
      { at: 0, value: 1 },
      { at: 4.2, value: 0.7 },
      { at: 8.0, value: 0.45 },
    ],
    blow: [
      [2.5, 3.1],
      [3.45, 4.05],
    ],
    sounds: [
      { at: 0.9, sound: 'pickUp' },
      { at: 9.55, sound: 'putDown' },
    ],
  },
  /* Not blown on: scalded at 2.7, tea over the rim at 2.9, blown on late, a wary sip at 8.3. */
  'sip-mug-hot': {
    props: [
      {
        prop: 'mug',
        paw: 'right',
        take: 0.9,
        release: 9.9,
        presented: [[5.3, 7.8]],
        tipped: [
          [2.35, 2.85],
          [8.3, 8.8],
        ],
      },
    ],
    level: [
      { at: 2.5, value: 1 },
      { at: 2.7, value: 0.95 },
      { at: 2.88, value: 0.95 },
      { at: 3.0, value: 0.8 },
      { at: 8.4, value: 0.8 },
      { at: 8.75, value: 0.74 },
    ],
    smoke: [
      { at: 0, value: 1 },
      { at: 7.4, value: 0.6 },
    ],
    blow: [
      [5.6, 6.3],
      [6.65, 7.35],
    ],
    splash: [2.9],
    sounds: [
      { at: 0.9, sound: 'pickUp' },
      { at: 2.9, sound: 'splash' },
      { at: 9.9, sound: 'putDown' },
    ],
  },
  /* A sandwich: taken 0.9, bitten at 2.5, 4.9 and 7.2, the rest put down at 9.4. */
  'eat-sandwich': {
    props: [
      {
        prop: 'sandwich',
        paw: 'right',
        take: 0.9,
        release: 9.4,
        tipped: [
          [2.1, 2.95],
          [4.5, 5.35],
          [6.8, 7.65],
        ],
      },
    ],
    bites: [2.5, 4.9, 7.2],
    sounds: [
      { at: 0.9, sound: 'pickUp' },
      { at: 2.5, sound: 'cloth' },
      { at: 4.9, sound: 'cloth' },
      { at: 7.2, sound: 'cloth' },
      { at: 9.4, sound: 'putDown' },
    ],
  },
  /* One good bite, then it slips on the way back up at 4.55 and is on the floor by 4.9. */
  'eat-sandwich-drop': {
    props: [
      {
        prop: 'sandwich',
        paw: 'right',
        take: 0.9,
        dropped: 4.55,
        tipped: [[2.1, 2.95]],
      },
    ],
    bites: [2.5],
    sounds: [
      { at: 0.9, sound: 'pickUp' },
      { at: 2.5, sound: 'cloth' },
      { at: 4.9, sound: 'putDown' },
    ],
  },
};
