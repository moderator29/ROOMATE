/**
 * What a cat is, as data.
 *
 * The flat has an animal in it. It is not a person: it does not talk, it has
 * no needs panel, and it is never a character you can be. It has two meters
 * of its own, a place it is, and a thing it is doing — and everything it does
 * lands on the household's real numbers, which is the whole reason it exists.
 *
 * The types live here, the numbers live in `tuning.ts`, the words live in
 * `copy.ts`, and the rules that read all three live in
 * `packages/sim/src/pet`. Nothing in this folder knows that a screen exists.
 */

import type { NeedKey } from '../needs.js';
import type { CatCopyId } from './copy.js';

/* -------------------------------------------------------------- the cat */

/** Everything the cat can be doing. One of these is always true. */
export type CatBehaviourId =
  /** Asleep somewhere warm. The flat's default state of peace. */
  | 'sleeping'
  /** Awake, settled, watching the room. Costs nobody anything. */
  | 'loafing'
  /** Standing by the bowl telling the flat about it. */
  | 'asking'
  /** Between your feet, at the worst moment, every time. */
  | 'underfoot'
  /** Putting a thing on the floor to see what it does. */
  | 'knocking'
  /** Leaving a layer of itself on the furniture. */
  | 'shedding'
  /** Using the tray. Fine, until nobody empties it. */
  | 'tray'
  /** Into the larder, because nobody filled the bowl. */
  | 'raiding'
  /** Three in the morning, at full volume, for no stated reason. */
  | 'night-yowl'
  /** Under a bed, quiet, off its food. The one state that is not funny. */
  | 'hiding';

/** Where the cat is. Each one is a real prop in the flat, named by its id. */
export type CatSpotId =
  'sofa-back' | 'windowsill' | 'rug' | 'counter' | 'shelf' | 'under-bed' | 'wardrobe-top' | 'bowl';

export interface CatSpotDef {
  readonly id: CatSpotId;
  /** The object in `apartment/flat-3b.ts` the cat sits on or under. */
  readonly objectId: string;
  /** Three or four words. It labels a row on the household panel. */
  readonly label: string;
  /** Warm spots are where it sleeps. Cool ones are where it watches from. */
  readonly warm: boolean;
}

/* ------------------------------------------------------- what it causes */

/** A thing somebody has to deal with, left behind by the cat. */
export type CatJobKind =
  /** A broken thing on the floor. Somebody has to sweep it. */
  | 'sweep'
  /** Fur on everything soft. */
  | 'fur'
  /** A raided shelf, wiped down. */
  | 'wipe'
  /** The tray, which is nobody's favourite job. */
  | 'tray'
  /** The bowl, after a feed. Even kindness makes work. */
  | 'bowl';

export interface CatJobDef {
  readonly kind: CatJobKind;
  /** Player-facing, twelve words or fewer. */
  readonly label: string;
  /** Points of flat cleanliness doing it puts back. */
  readonly cleanlinessRestore: number;
  /** Sim minutes it takes. Short: these are chores, not projects. */
  readonly minutes: number;
}

/**
 * What a finished behaviour does to the flat. Applied once, at the end.
 *
 * Only a behaviour with one of these says anything: a cat asleep on the
 * sofa is not an event and should never put a line on the player's screen.
 */
export interface CatConsequenceDef {
  /** The line the flat reads. Twelve words or fewer, from `copy.ts`. */
  readonly lineId: CatCopyId;
  /** The line instead, when `moneyDelta` landed. A mess with a number on it. */
  readonly lineIfCost?: CatCopyId;
  /** Points off the flat's cleanliness. Negative dirties it. */
  readonly cleanlinessDelta?: number;
  /** Applied once to every raccoon at home. */
  readonly needDeltas?: Partial<Record<NeedKey, number>>;
  /** The job it leaves behind, if any. */
  readonly job?: CatJobKind;
  /** Coins it costs the flat, in minor units, as a negative number. */
  readonly moneyDelta?: number;
  /**
   * Chance that `moneyDelta` lands at all, 0 to 1. Left unset means always.
   * Rolled on the cat's own seeded generator: most knocked-off things are a
   * pen, and the one that is the good mug has to be the same one every
   * replay of the same flat.
   */
  readonly moneyChance?: number;
  /** Whether this one counts as the tray having been used. */
  readonly trayUse?: boolean;
  /** Whether the owner answers for this one when bonds are scored. */
  readonly ownerAnswersFor?: boolean;
  /** Portions of the household's own food it got through. */
  readonly larderPortions?: number;
}

/**
 * When a behaviour is allowed to be chosen.
 *
 * Data rather than a predicate, so every trigger in the game is readable in
 * one table and the sim holds no cat-shaped special cases. Every field that
 * is set has to pass; a trigger with no fields set is always eligible.
 */
export interface CatTriggerDef {
  readonly fedBelow?: number;
  readonly fedAtLeast?: number;
  readonly contentBelow?: number;
  readonly contentAtLeast?: number;
  /** Sim hour range, inclusive of `from` and exclusive of `to`. Wraps midnight. */
  readonly hours?: { readonly from: number; readonly to: number };
  /** Needs at least one raccoon in the flat. Nobody to trip over, no tripping. */
  readonly someoneHome?: boolean;
  /** Needs at least one raccoon asleep. */
  readonly someoneAsleep?: boolean;
  /** Sim minutes that must have passed since the tray was last used. */
  readonly sinceTrayMinutes?: number;
  /**
   * Portions of the household's own food that must be in for this one.
   *
   * The gate that makes neglect bite both ways: a cat can feed itself out of
   * a stocked larder for ever, so a flat that keeps food keeps a well cat
   * and an expensive one. A flat with nothing in is where the cat goes
   * hungry, and that is the only route to the quiet state.
   */
  readonly larderAtLeast?: number;
}

export interface CatBehaviourDef {
  readonly id: CatBehaviourId;
  /** Two or three words, present tense. It labels what the cat is doing. */
  readonly name: string;
  /** What the flat sees, twelve words or fewer. */
  readonly line: string;
  /** Sim minutes it lasts. */
  readonly minutes: number;
  /** Relative chance of being picked among everything else eligible. */
  readonly weight: number;
  readonly trigger: CatTriggerDef;
  /** Applied per sim hour to every raccoon at home while it runs. */
  readonly needRate?: Partial<Record<NeedKey, number>>;
  /** What it does to the cat's own two meters, once, at the end. */
  readonly fedDelta?: number;
  readonly contentDelta?: number;
  readonly onFinish?: CatConsequenceDef;
  /** Spots this one happens at. Empty means wherever the cat already is. */
  readonly spots?: readonly CatSpotId[];
}

/* ------------------------------------------------------------- the care */

/** Something a raccoon can do about the cat. */
export type CatActionId = 'feed' | 'play' | 'empty-tray' | 'brush' | 'vet';

export interface CatActionDef {
  readonly id: CatActionId;
  /** Player-facing verb, four words or fewer. */
  readonly label: string;
  /** What it is, twelve words or fewer. */
  readonly line: string;
  /** Sim minutes it takes. */
  readonly minutes: number;
  readonly fedDelta?: number;
  readonly contentDelta?: number;
  /** Coins in minor units, as a positive cost. Resolved here, never passed in. */
  readonly costMinor?: number;
  /** Portions of cat food it uses up. */
  readonly foodPortions?: number;
  /** Bags of litter it uses up. */
  readonly litterFills?: number;
  /** The job it leaves behind. */
  readonly job?: CatJobKind;
  /** Jobs of this kind it clears. */
  readonly clears?: CatJobKind;
  /** What the raccoon doing it gets out of it. */
  readonly needDeltas?: Partial<Record<NeedKey, number>>;
  /** Whether it is the one thing that gets a poorly cat back on its feet. */
  readonly mends?: boolean;
  /** What the player reads when it worked. Twelve words or fewer. */
  readonly outcome: string;
}

/* -------------------------------------------------------------- grievance */

/** Why a bond moved because of the cat. */
export type CatBondMoverId = 'cat-cleaned-up' | 'cat-neglected' | 'cat-job-left';

export interface CatBondMoverDef {
  readonly id: CatBondMoverId;
  /** Three to six words. It labels a row on the Friends screen. */
  readonly label: string;
  readonly direction: 'up' | 'down';
}
