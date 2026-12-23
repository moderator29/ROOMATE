/**
 * What a roommate is, as data.
 *
 * Everything here is immutable and part of the save. No function in the AI
 * mutates an agent; each step hands back the next one, which is what lets the
 * same seed replay the same day.
 */

import type { GivingWay } from './passage.js';
import type { BlockedObject } from './blocked.js';
import type { CharacterId, GoalId, InteractionVerb } from '@roomate/content';
import type { MoverState } from '../core/movement.js';
import type { Point } from './navigate.js';
import type { Needs } from '../needs/needs.js';

/** What a raccoon is physically doing this tick. */
export type AgentActivity = 'idle' | 'walking' | 'using';

export interface Mood {
  /** -100 miserable to +100 delighted. Drifts back to the personality baseline. */
  readonly valence: number;
}

/** Why one raccoon is annoyed with another, or with the player. */
export type GrievanceKind = 'left-dishes' | 'ate-my-food' | 'pulled-a-fast-one';

export interface Grievance {
  readonly aboutId: string;
  readonly kind: GrievanceKind;
  /** What was left where. A second mess is a second grievance, not a repeat. */
  readonly objectId: string;
  /** Sim day it happened. Older than AI.grievanceDecayDays stops counting. */
  readonly day: number;
}

/**
 * Why one raccoon thinks well of another.
 *
 * The mirror of `Grievance`, and it did not exist: memory in this flat was
 * resentment only, so a week of being looked after left no trace while one
 * unwashed plate lasted three days. A fondness is the same shape as a
 * grievance on purpose — bounded per person, decaying by day — because the
 * two are read side by side in `respondTo` and anything asymmetric in the
 * shape would turn into an asymmetry in the rules by accident.
 */
export type FondnessKind = 'gave-a-gift' | 'cleaned-up-after-me' | 'made-me-laugh';

export interface Fondness {
  readonly aboutId: string;
  readonly kind: FondnessKind;
  /** What it was about: the gift, the plate, the prank. Dedupes repeats. */
  readonly objectId: string;
  /** Sim day it happened. Older than `RESPOND.fondness.decayDays` stops counting. */
  readonly day: number;
}

export interface Relationship {
  readonly withId: string;
  /** -100 to 100, moves fast. Decides whether a complaint stays a complaint. */
  readonly warmth: number;
  /** -100 to 100, moves slowly and only on consequential acts. */
  readonly trust: number;
}

/** Something somebody left for somebody else to deal with. */
export interface Mess {
  readonly objectId: string;
  /** Who made it. An agent id, or the player's. */
  readonly byId: string;
  readonly day: number;
}

export interface Agent {
  readonly id: CharacterId;
  readonly mover: MoverState;
  readonly needs: Needs;
  readonly mood: Mood;
  readonly goal: GoalId | null;
  readonly targetObjectId: string | null;
  readonly verb: InteractionVerb | null;
  /**
   * The seat he has claimed: which piece it is on, the target itself or a
   * chair drawn up to it (`interact/seating.ts`), and which place on it.
   * Null for a job done on his feet.
   */
  readonly seatOn: string | null;
  readonly seat: number;
  readonly activity: AgentActivity;
  /** Sim minutes left of the interaction in hand. */
  readonly remainingMinutes: number;
  /** The last object this raccoon finished with, so it varies what it does. */
  readonly lastObjectId: string | null;
  /** Waypoints still to walk through before the target itself. */
  readonly path: readonly Point[];
  /** Sim minutes spent walking to the current target, for the give-up timer. */
  readonly walkedMinutes: number;
  /** Sim minutes of that walk spent getting nowhere, for the unwedge. */
  readonly stalledMinutes: number;
  /** Sim minutes he has been in a place too narrow for two (`passage.ts`). */
  readonly passageMinutes: number;
  /** Whom he has stepped out of the way of, and where; null on his own way. */
  readonly givingWay: GivingWay | null;
  /** Where the walk last measured him, to tell progress from standing still. */
  readonly wasAt: Point | null;
  /** Absolute sim minute this agent may next re-decide. */
  readonly nextDecisionMinute: number;
  /** Objects this raccoon could not reach lately, each until a retry minute. */
  readonly blocked: readonly BlockedObject[];
  readonly grievances: readonly Grievance[];
  /** The good moments, bounded and decaying the same way the bad ones are. */
  readonly fondness: readonly Fondness[];
  readonly relationships: readonly Relationship[];
}

/** A line a roommate said, with who said it, for the bubble queue. */
export interface AgentLine {
  readonly agentId: CharacterId;
  readonly text: string;
}
