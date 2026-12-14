/**
 * What an activity is made of, as data.
 *
 * `docs/design/ACTIVITIES.md` is the brief. An activity is something a raccoon
 * physically does at a venue for a stretch of sim minutes: a run of beats, each
 * at one prop with one animation, paid for at the door before the first beat
 * starts. The rules that read these shapes are pure and live in
 * `packages/sim/src/activity/`.
 *
 * Nothing here draws, reads a clock or rolls a number.
 */

import type { NeedKey } from '../needs.js';

export type ActivityId =
  | 'gym-workout'
  | 'lane-swim'
  | 'basketball'
  | 'football'
  | 'tennis'
  | 'jog-loop'
  | 'picnic'
  | 'parachute-tandem'
  | 'parachute-solo'
  | 'bowling'
  | 'arcade'
  | 'cinema'
  | 'beach-day'
  | 'paddleboard'
  | 'rooftop-event';

export type ActivityVenueId =
  | 'sports-centre'
  | 'green-courts'
  | 'green-pitch'
  | 'the-green'
  | 'drop-zone'
  | 'bowl'
  | 'arcade-hall'
  | 'picture-house'
  | 'saltmere-sands'
  | 'quay-roofs';

/** What practice at an activity makes a raccoon better at. */
export type SkillId = 'fitness' | 'ball' | 'bowling' | 'reflex' | 'sky';

/** How a session went. Rolled from the seed and the skill, never chosen. */
export type ActivityGrade = 'rough' | 'decent' | 'great';

/** Whether the session is a timed run of beats, or a jump with its own phases. */
export type ActivityExperience = 'timed' | 'parachute';

/** Why a booking, a start or a settle was refused. Each has a sentence in the copy. */
export type ActivityRefusalId =
  | 'unknown-activity'
  | 'closed'
  | 'already-in'
  | 'full'
  | 'short'
  | 'too-tired'
  | 'weather'
  | 'needs-skill'
  | 'unpaid'
  | 'not-finished'
  | 'nothing-owed'
  | 'airborne';

/**
 * One thing the raccoon does, at one prop, for a stretch of the session. Beats
 * run in order and none is skipped: this is what stops an activity being a
 * button that completes at once.
 */
export interface ActivityBeat {
  readonly id: string;
  /** Two or three words, shown in the progress chip. */
  readonly label: string;
  /** Sim minutes. The beats of an activity add up to its length. */
  readonly minutes: number;
  /** The prop the beat is performed at, as the prop registry names it. */
  readonly prop: string;
  /** The animation Lane 3 provides for it (`docs/design/ACTIVITIES.md` §8). */
  readonly clip: string;
}

/** A venue that hosts activities, with the hours its doors keep. */
export interface ActivityVenueDef {
  readonly id: ActivityVenueId;
  readonly name: string;
  /** Twelve words or fewer. */
  readonly line: string;
  /** Opening and closing as minutes of the day; null is never shut. */
  readonly hours: { readonly opens: number; readonly closes: number } | null;
}

/** When a session can start. */
export type ActivitySlot =
  | { readonly kind: 'walk-up' }
  | {
      readonly kind: 'every';
      /** A session starts every this many minutes, from `from`, last at `until`. */
      readonly minutes: number;
      readonly from: number;
      readonly until: number;
    };

export interface ActivityDef {
  readonly id: ActivityId;
  /** Two or three words. It is a button. */
  readonly name: string;
  /** Twelve words or fewer, what it does for you in plain words. */
  readonly line: string;
  readonly venue: ActivityVenueId;
  /** Outdoor activities are refused in a storm. */
  readonly outdoor: boolean;
  /** Paid at the door, in minor units. Zero is free. */
  readonly priceMinor: number;
  readonly slot: ActivitySlot;
  /** Players one slot holds. */
  readonly seats: number;
  readonly beats: readonly ActivityBeat[];
  /** What the whole session does to the needs, spread over its minutes. */
  readonly needs: Partial<Record<NeedKey, number>>;
  /** What finishing adds on top, scaled by the grade. Leaving early forfeits it. */
  readonly finishBonus: Partial<Record<NeedKey, number>>;
  /** The skill it practises; null for things that are not a skill, like a film. */
  readonly skill: SkillId | null;
  /** Practice a decent session adds to the skill. */
  readonly practice: number;
  /** Below this energy the desk sends you home to sleep first. */
  readonly minEnergy: number;
  /** Whether leaving before the slot starts gives the money back. */
  readonly refundBeforeStart: boolean;
  /** A house prize paid on a session at or above a grade; null is none. */
  readonly prize: { readonly minor: number; readonly on: ActivityGrade } | null;
  /** A skill level needed to book; null is open to anyone. */
  readonly requires: { readonly skill: SkillId; readonly level: number } | null;
  readonly experience: ActivityExperience;
  /** Short lines staff and the world say while it runs. Never about money. */
  readonly jokes: readonly string[];
}
