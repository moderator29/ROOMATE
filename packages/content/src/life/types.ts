/**
 * A Spell: one stretch of life that takes a raccoon out of the ordinary.
 *
 * The founder asked for six things — illness and the clinic, nights out,
 * neighbour rows, being taken in and questioned, being away for a while,
 * and school. Six systems would be six half-features. They are all the same
 * shape, so this file is that shape, once:
 *
 *   a raccoon leaves ordinary life for a while, something is at stake, sim
 *   days pass, coins and needs and bonds move, the others feel the absence,
 *   and the raccoon comes back changed.
 *
 * That stretch is **a Spell**. A Spell is a stack of stages; a stage runs
 * for a number of sim days, bends the needs while it runs, and hands on to
 * another stage or to an ending. Anyone in the flat can act on a Spell —
 * the one living it, or a roommate looking after them — and every action is
 * data with its own price, its own care and its own line.
 *
 * So a seventh kind of trouble is a data file, not a subsystem. The rules
 * that read all of this live in `packages/sim/src/life`, and they are pure:
 * a Spell advances on the sim clock, never on wall-clock time.
 *
 * Every price here is an integer in minor units through `coins()`, and a
 * fee is resolved from this data server-side. A client says "I did this";
 * what it cost is worked out from the definition, never sent.
 */

import type { NeedKey } from '../needs.js';

/** The six kinds the founder named. Two are drawn; four are laid in. */
export type SpellKindId = 'illness' | 'night' | 'dispute' | 'custody' | 'away' | 'study';

/** Who a Spell belongs to, and who an action was taken by. */
export type SpellWho = string;

/**
 * How a Spell begins.
 *
 * `risk` builds from causes the player can see and warns before it bites;
 * `chosen` is walked into on purpose and quotes its price first. Nothing
 * else is allowed: a Spell that arrives from nowhere is a bug, not drama.
 */
export interface SpellOnsetDef {
  readonly how: 'risk' | 'chosen';
  /** `risk` only: the risk at which the warning card appears, 0 to 1. */
  readonly warnAt?: number;
  /** `risk` only: the risk at which the Spell actually begins, 0 to 1. */
  readonly startAt?: number;
  /** The stage it opens on. */
  readonly stageId: string;
}

/** One stage of a Spell: a stretch of days with its own weather. */
export interface SpellStageDef {
  readonly id: string;
  /** Two or three words. It is a badge. */
  readonly name: string;
  /** What it feels like, twelve words or fewer. */
  readonly line: string;
  /** Sim days it runs for. Fractions are allowed: a night out is a quarter. */
  readonly days: number;
  /** Multiplies a need's decay while the stage runs. 2 means twice as fast. */
  readonly needRate?: Partial<Record<NeedKey, number>>;
  /** Points added per sim hour while the stage runs: rest, company, a drip. */
  readonly needGain?: Partial<Record<NeedKey, number>>;
  /** True while the raccoon is not in the flat, which is what lands on the others. */
  readonly awayFromFlat: boolean;
  /** Care points needed by the end of the stage to take the kind way out. */
  readonly careNeeded?: number;
  /** Where enough care sends it. */
  readonly ifHelped?: string;
  /** Where too little care sends it. */
  readonly ifIgnored?: string;
  /** Where it goes with no care rule at all. */
  readonly then?: string;
  /** The ending it reaches instead of another stage. */
  readonly ending?: string;
}

/** One thing somebody can do about a Spell. */
export interface SpellActionDef {
  readonly id: string;
  /** What the button says. Twelve words or fewer. */
  readonly label: string;
  /** What it does, in plain words. */
  readonly line: string;
  /** `self` is the raccoon living it; `other` is a roommate looking after them. */
  readonly by: 'self' | 'other';
  /** Stages it is offered in. Empty means every stage. */
  readonly stages: readonly string[];
  /** What it costs, in minor units. Resolved from here and nowhere else. */
  readonly costMinor?: number;
  /** Care points it adds towards the stage's `careNeeded`. */
  readonly care?: number;
  /** Bond points it moves for whoever did it. */
  readonly bond?: number;
  readonly needDeltas?: Partial<Record<NeedKey, number>>;
  /** Jumps straight to this stage rather than waiting the stage out. */
  readonly jump?: string;
  /** What the player is told once it is done. Twelve words or fewer. */
  readonly outcome: string;
  /** Offered once per Spell. */
  readonly once?: boolean;
}

/** How a Spell finishes, and what it leaves behind. */
export interface SpellEndingDef {
  readonly id: string;
  /** Two or three words. It heads the card. */
  readonly name: string;
  /** How it reads, twelve words or fewer. */
  readonly line: string;
  readonly needDeltas?: Partial<Record<NeedKey, number>>;
  /** Coins in or out at the end. Negative is a bill. */
  readonly moneyDelta?: number;
  /** Bond points for every roommate who helped. */
  readonly bondPerHelper?: number;
  /** Bond points off everybody, when nobody did a thing. */
  readonly bondIfAlone?: number;
}

/** What one day of absence lands on the raccoons still in the flat. */
export interface SpellBurdenDef {
  /** True when their share of the rent still has to be found. */
  readonly rentShare: boolean;
  /** Chores of theirs that nobody is doing, per day away. */
  readonly choresPerDay: number;
  /** How it reads on the other raccoons' screen. Twelve words or fewer. */
  readonly line: string;
}

/** One kind of trouble, start to finish. */
export interface SpellDef {
  readonly id: string;
  readonly kind: SpellKindId;
  /** Two or three words. It is a card title. */
  readonly name: string;
  /** The pitch, twelve words or fewer. */
  readonly line: string;
  /**
   * False means laid in but not drawn: the data is here and the rules read
   * it, and no screen offers it. The Den's rule — a thing with nothing
   * behind it is removed from the screen, never shown dead.
   */
  readonly drawn: boolean;
  /** The place it is lived out at, when it is not the flat. */
  readonly placeKey?: string;
  /** Who owns the gap, for a Spell that is laid in and not drawn. */
  readonly owedBy?: string;
  readonly onset: SpellOnsetDef;
  readonly stages: readonly SpellStageDef[];
  readonly actions: readonly SpellActionDef[];
  readonly endings: readonly SpellEndingDef[];
  readonly burden: SpellBurdenDef;
}

/** A Spell actually happening to somebody. Pure data, safe to persist. */
export interface Spell {
  readonly defId: string;
  readonly who: SpellWho;
  /** The sim day it began. Day one is move-in day. */
  readonly startedDay: number;
  readonly stageId: string;
  /** When the current stage began, on the sim clock. */
  readonly stageStarted: { readonly day: number; readonly minuteOfDay: number };
  /** Care points gathered in this stage. Reset when a stage turns. */
  readonly care: number;
  /** Coins this Spell has taken, in minor units. */
  readonly spentMinor: number;
  /** Action ids already used, so a `once` action stays once. */
  readonly done: readonly string[];
  /** Everybody who did something for them. Each counted once. */
  readonly helpers: readonly SpellWho[];
  /** The ending id, once it has one. Null while it runs. */
  readonly ending: string | null;
}
