/**
 * The shapes a story is written in.
 *
 * `docs/design/STORY-BIBLE.md` is the writer's room; this is what a writer
 * hands the game. The rules that run a mission live in
 * `packages/sim/src/story/missions.ts` and never hold a word of copy, the
 * same split as quests and journey beats: the sim handles ids and counts,
 * content holds the lines and the numbers.
 *
 * Every mission answers the eleven questions section 15 of the founder's
 * 14 December directive asks of one: objective, context, trigger, character,
 * location, required interactions, progress, cancellation, reward,
 * consequences, checkpoint. The field each one lives in is named on it.
 */

import type { CharacterId } from '../characters.js';

/** Who says a line in a staged scene. `you` is the player's own raccoon. */
export type Speaker = CharacterId | 'you' | 'note' | 'keeper-pell' | 'keeper-mirek';

/** One line of a staged scene. Twelve words or fewer on screen. */
export interface SceneLine {
  readonly speaker: Speaker;
  readonly line: string;
}

/**
 * Something the player has to do. Objectives run in order, one at a time,
 * so the chip on screen only ever names one thing.
 *
 * - `talk`: say hello to, or act with, any one of `with` who is not you.
 *   A list because the player may *be* the first name on it.
 * - `arrive`: get to a place, on foot, by door or by journey.
 * - `buy`: buy `count` things at a place (any of `place` when given).
 * - `choose`: answer a decision written in the mission's `decisions`.
 * - `do`: use a verb in the flat (`verb`, from the verb table) on any of
 *   `targets` (an object or roommate id); an empty list means anything.
 * - `pay`: money really leaves the Jar for one of `payments`. Never a
 *   pretend payment: the client reports it only once the Jar has moved.
 */
export type ObjectiveDef =
  | {
      readonly kind: 'talk';
      readonly id: string;
      readonly with: readonly CharacterId[];
      /** `{name}` is filled with whoever the player is asked to talk to. */
      readonly label: string;
    }
  | {
      readonly kind: 'arrive';
      readonly id: string;
      readonly place: string;
      readonly label: string;
      /** Going there was only ever for the step after it: done some other way, both are done. */
      readonly onlyForNext?: true;
    }
  | {
      readonly kind: 'buy';
      readonly id: string;
      readonly count: number;
      readonly places: readonly string[];
      /** Only these count, by catalogue id. Left out, anything does. */
      readonly items?: readonly string[];
      /** Said over the counter once it is bought. */
      readonly said?: readonly SceneLine[];
      readonly label: string;
    }
  | {
      readonly kind: 'choose';
      readonly id: string;
      readonly decision: string;
      readonly label: string;
    }
  | {
      readonly kind: 'do';
      readonly id: string;
      readonly verb: string;
      readonly targets: readonly string[];
      readonly label: string;
    }
  | {
      readonly kind: 'pay';
      readonly id: string;
      readonly payments: readonly StoryPayment[];
      readonly label: string;
    };

/** What a real Jar payment was for, as the story hears it. */
export type StoryPayment = 'rent' | 'bill' | 'spend' | 'transfer';

/** A trust nudge between two raccoons. `you` is the player. */
export interface TrustNudge {
  readonly from: CharacterId | 'you';
  readonly to: CharacterId | 'you';
  readonly delta: number;
}

/** What finishing something leaves behind in the story. Consequences. */
export interface Consequence {
  readonly flags?: readonly string[];
  readonly trust?: readonly TrustNudge[];
}

export interface DecisionOption {
  readonly id: string;
  /** The button. Four words or so. */
  readonly label: string;
  /**
   * Coins this option costs, in minor units, paid through the real Jar
   * before the option counts. Shown on the button before the tap.
   */
  readonly costMinor?: number;
  /** The Trail's line for that payment, when the option has a price. */
  readonly trail?: string;
  /** Who answers, and what they say, once it is chosen. */
  readonly reply: readonly SceneLine[];
  readonly then: Consequence;
}

export interface DecisionDef {
  readonly id: string;
  readonly prompt: SceneLine;
  readonly options: readonly DecisionOption[];
}

/** When a mission is offered. Trigger. */
export interface MissionTrigger {
  /** The mission that must be finished first, or null for a chapter's first. */
  readonly after: string | null;
  /**
   * Hours of the sim day it can begin in, `[from, to)`, wrapping midnight.
   * Left out, any hour. A mission never *starts* mid-journey either way.
   */
  readonly hours?: readonly [number, number];
}

export interface MissionDef {
  readonly id: string;
  readonly chapter: number;
  /** Order inside the chapter, from one. */
  readonly order: number;
  /** On the title card and the chip. Three or four words. Objective. */
  readonly title: string;
  /** One line of why, under the title. Context. */
  readonly context: string;
  /** The raccoons the mission is about, for the card's portraits. Character. */
  readonly cast: readonly CharacterId[];
  /** Where it mostly happens, for the map pin. Location. */
  readonly place: string;
  readonly trigger: MissionTrigger;
  /** The staged opening, played over the world before control returns. */
  readonly opening: readonly SceneLine[];
  /** Required interactions, in order. Progress is counted against these. */
  readonly objectives: readonly ObjectiveDef[];
  readonly decisions?: readonly DecisionDef[];
  /** Said as the mission closes, before the reward line. */
  readonly closing: readonly SceneLine[];
  /** Paid into the Jar when it finishes, in minor units. Reward. */
  readonly rewardMinor: number;
  /** Consequences of finishing, whatever was chosen on the way. */
  readonly then: Consequence;
  /**
   * Whether the player may walk away from it. Cancellation. An abandoned
   * mission goes back to its checkpoint, which is its own start, and can be
   * picked up again; nothing it already paid or cost is undone.
   */
  readonly abandonable: boolean;
  /**
   * Begun by the flat itself, as a scene ends, and never offered: no title
   * card, no opening and no finish card. Walking away from it is the end of
   * it, and a story that began without it goes on without it.
   */
  readonly quiet?: true;
}

export interface ChapterDef {
  readonly number: number;
  readonly title: string;
  /** The line under the chapter card. */
  readonly line: string;
  readonly missions: readonly MissionDef[];
}
