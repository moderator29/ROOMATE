/**
 * What a roommate is, as data.
 *
 * Everything here is immutable and part of the save. No function in the AI
 * mutates an agent; each step hands back the next one, which is what lets the
 * same seed replay the same day.
 */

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
export type GrievanceKind = 'left-dishes' | 'ate-my-food';

export interface Grievance {
  readonly aboutId: string;
  readonly kind: GrievanceKind;
  /** What was left where. A second mess is a second grievance, not a repeat. */
  readonly objectId: string;
  /** Sim day it happened. Older than AI.grievanceDecayDays stops counting. */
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
   * Which seat of the target this raccoon has claimed. Only a sofa has more
   * than one; everything else is seat 0 and always was.
   */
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
  /** Where the walk last measured him, to tell progress from standing still. */
  readonly wasAt: Point | null;
  /** Absolute sim minute this agent may next re-decide. */
  readonly nextDecisionMinute: number;
  /** Objects this raccoon could not reach today, so it stops trying. */
  readonly blockedObjectIds: readonly string[];
  readonly grievances: readonly Grievance[];
  readonly relationships: readonly Relationship[];
}

/** A line a roommate said, with who said it, for the bubble queue. */
export interface AgentLine {
  readonly agentId: CharacterId;
  readonly text: string;
}
