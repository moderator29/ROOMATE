/**
 * What can happen when a raccoon uses an everyday thing: the flat's
 * interaction it belongs to, and the ways it can go. Mostly it goes well.
 * Now and then it goes wrong in a small, funny, harmless way
 * (`docs/founder/COMEDY-LIBRARY.md`): the water goes down the wrong pipe.
 *
 * The sim rolls one outcome when the action starts (`interact/handheld.ts`,
 * seeded); the body plays that outcome's clip, the needs take its deltas
 * on top of the interaction's own, and he says its line as he finishes.
 * Weights are shares of the whole, tuned so a mishap is a surprise: about
 * one drink in seven.
 */

import { CLOCK } from '../clock.js';
import type { CharacterId } from '../characters.js';
import type { NeedKey } from '../needs.js';
import { EVERYDAY_CLIP_DEFS } from './clips.js';
import type { EverydayClip } from './names.js';
import type { HandheldPropId } from './props.js';

export interface HandheldOutcome {
  readonly id: string;
  /** Its share of the rolls, against the others in the flow. */
  readonly weight: number;
  readonly clip: EverydayClip;
  /** Added to the interaction's own need changes. */
  readonly needDeltas?: Partial<Record<NeedKey, number>>;
  /** Added to the interaction's own mess: a spill is the flat's problem too. */
  readonly cleanlinessDelta?: number;
  /** What he says as he finishes. Twelve words or fewer. */
  readonly line?: string;
  /** How a manner of raccoon does the same thing in his own way (`MANNERS`): his clip, his line. */
  readonly manners?: Partial<
    Record<Manner, { readonly clip: EverydayClip; readonly line?: string }>
  >;
}

/**
 * How each of them does everything. The same bottle of water is an event to
 * The Boss, evidence to The Student and an opportunity to The Freeloader.
 */
export type Manner = 'grand' | 'nervy' | 'greedy' | 'plain';
export const MANNERS: Readonly<Record<CharacterId, Manner>> = {
  boss: 'grand',
  billpayer: 'plain',
  freeloader: 'greedy',
  bosslady: 'grand',
  landlord: 'grand',
  cryptodegen: 'nervy',
  nightowl: 'nervy',
  gymbro: 'greedy',
  rider: 'greedy',
  shopkeeper: 'plain',
  cook: 'greedy',
  server: 'plain',
  caretaker: 'plain',
  meterreader: 'nervy',
  nurse: 'plain',
  student: 'nervy',
  influencer: 'grand',
  musician: 'greedy',
  techbro: 'plain',
  banker: 'grand',
};

/** An outcome as this raccoon plays it: his own clip and line where his manner has them. */
export function outcomeAs(outcome: HandheldOutcome, who: CharacterId): HandheldOutcome {
  const own = outcome.manners?.[MANNERS[who]];
  return own === undefined ? outcome : { ...outcome, ...own };
}

/**
 * One everyday action as the action contract asks every thing to say it
 * (`docs/team/action-contract.md`, body side): where he stands, what his
 * body ends up against, the way in, the action, the way out, when a cancel
 * may still reverse, the thing in his paw, and what it leaves changed.
 *
 * It needs no phases and no messages of its own: approach and align are
 * the flat's (the stand point is the thing's own, `standAt: 'object'`),
 * and enter, hold and leave are the three parts of its clip
 * (`EVERYDAY_PHASES`), which is authored as one take so the paw never
 * lets go between them.
 */
export interface HandheldFlow {
  /** He stands where the thing it is done at says (`planApproach`), facing it. */
  readonly standAt: 'object';
  /**
   * What his body is against: a surface at his own height, metres over
   * the floor, and how far in from its edge the thing stands. The
   * raccoon-cut worktop is 0.60 and a paw comes down within 0.15 of its
   * edge (`REST.cutFor`, bodies' measures).
   */
  readonly anchor: { readonly surfaceM: number; readonly reachM: number };
  /** The share of the way in after which a cancel finishes it first. */
  readonly cancelFrom: number;
  /** The thing in his paw: it appears in enter and is gone by the end of leave. */
  readonly prop: HandheldPropId;
  /** What is different after, and whether it stays when he has gone. */
  readonly changes: readonly { readonly what: string; readonly stays: boolean }[];
  readonly outcomes: readonly HandheldOutcome[];
}

/**
 * Where each clip's way in ends and its way out begins, seconds: enter is
 * 0 to `holdFrom` (the thing picked up and made ready), hold is the action
 * itself, leave is `leaveFrom` to the end (made safe and put back).
 */
export const EVERYDAY_PHASES: Readonly<
  Record<EverydayClip, { readonly holdFrom: number; readonly leaveFrom: number }>
> = {
  'drink-bottle': { holdFrom: 2.8, leaveFrom: 7.25 },
  'drink-bottle-grand': { holdFrom: 2.8, leaveFrom: 8.55 },
  'drink-bottle-nervy': { holdFrom: 3.15, leaveFrom: 7.3 },
  'drink-bottle-greedy': { holdFrom: 2.8, leaveFrom: 9.15 },
  'drink-bottle-splutter': { holdFrom: 2.8, leaveFrom: 6.5 },
  'sip-mug': { holdFrom: 1.9, leaveFrom: 8.6 },
  'sip-mug-hot': { holdFrom: 1.8, leaveFrom: 9.2 },
  'eat-sandwich': { holdFrom: 1.75, leaveFrom: 8.7 },
  'eat-sandwich-drop': { holdFrom: 1.75, leaveFrom: 7.6 },
};

/** How long each phase of a clip runs, seconds: what the server times a hold by. */
export function phaseSeconds(clip: EverydayClip): {
  readonly enter: number;
  readonly hold: number;
  readonly leave: number;
} {
  const { holdFrom, leaveFrom } = EVERYDAY_PHASES[clip];
  return {
    enter: holdFrom,
    hold: leaveFrom - holdFrom,
    leave: EVERYDAY_CLIP_DEFS[clip].seconds - leaveFrom,
  };
}

/** By interaction id (`interactions.ts`). */
export const HANDHELD_FLOWS: Readonly<Record<string, HandheldFlow>> = {
  'fridge-water': {
    standAt: 'object',
    anchor: { surfaceM: 0.6, reachM: 0.15 },
    /* Until the cap is off (2.3 of 2.8 s) the bottle just goes back. */
    cancelFrom: 0.8,
    prop: 'water-bottle',
    changes: [{ what: 'water-bottle-level', stays: true }],
    outcomes: [
      {
        id: 'fine',
        weight: 6,
        clip: 'drink-bottle',
        manners: {
          grand: { clip: 'drink-bottle-grand', line: 'Hm. A very good year for water.' },
          nervy: { clip: 'drink-bottle-nervy', line: 'It was that full when I found it.' },
          greedy: { clip: 'drink-bottle-greedy', line: 'I left you the bottle.' },
        },
      },
      {
        id: 'splutter',
        weight: 1,
        clip: 'drink-bottle-splutter',
        needDeltas: { sanity: -3, hygiene: -2 },
        cleanlinessDelta: -1,
        line: 'Wrong pipe. Nobody saw that.',
      },
    ],
  },
  'kettle-tea': {
    standAt: 'object',
    anchor: { surfaceM: 0.6, reachM: 0.15 },
    /* A mug lifted is a mug lifted: it goes back down from anywhere short of his mouth. */
    cancelFrom: 1,
    prop: 'mug',
    changes: [{ what: 'mug-level', stays: true }],
    outcomes: [
      { id: 'fine', weight: 5, clip: 'sip-mug' },
      {
        id: 'hot',
        weight: 2,
        clip: 'sip-mug-hot',
        needDeltas: { sanity: -2 },
        cleanlinessDelta: -1,
        line: 'Hot. Hot. Hot. Noted.',
      },
    ],
  },
  /* The fridge's own snack, eaten as a sandwich in the paw. */
  'fridge-snack': {
    standAt: 'object',
    anchor: { surfaceM: 0.6, reachM: 0.15 },
    cancelFrom: 1,
    prop: 'sandwich',
    changes: [{ what: 'sandwich-bites', stays: true }],
    outcomes: [
      { id: 'fine', weight: 7, clip: 'eat-sandwich' },
      {
        id: 'dropped',
        weight: 1,
        clip: 'eat-sandwich-drop',
        /* One bite of three, and the floor has the rest. */
        needDeltas: { hunger: -9, sanity: -3 },
        cleanlinessDelta: -2,
        line: 'Five second rule. Starting now.',
      },
    ],
  },
};

/** Sim minutes a clip takes to play once: what its interaction should last. */
export function clipMinutes(clip: EverydayClip): number {
  return (EVERYDAY_CLIP_DEFS[clip].seconds * 60) / CLOCK.secondsPerSimHour;
}
