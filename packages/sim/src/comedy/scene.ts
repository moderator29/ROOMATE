/**
 * What the comedy engine reads off the flat, and what a running bit holds.
 *
 * The caller (the server for a shared flat, the local game alone) builds the
 * scene from its real state: who is in, awake and hungry, what is in the
 * fridge, how clean it is, and whether this is a moment nobody should be
 * joking in. The engine never reaches past it.
 */

import type {
  BitRole,
  CharacterId,
  ChoiceKind,
  FlatFact,
  FlatScar,
  NeedKey,
  StageDirection,
} from '@roomate/content';
import type { RngState } from '../core/rng.js';
import type { Needs } from '../needs/needs.js';

export interface ComedyActor {
  /** A player's session id, or a roommate's character id. */
  readonly id: string;
  readonly character: CharacterId;
  /** A real person. Cast first: the clips come from them. */
  readonly isPlayer: boolean;
  readonly awake: boolean;
  /** Whether they are in the flat at all. Out at work is not in the scene. */
  readonly home: boolean;
  /**
   * In the middle of something they chose to do. They finish it first: a busy
   * actor is cast in nothing, and no bit starts while every player is busy.
   */
  readonly busy?: boolean;
  readonly needs: Needs;
}

export interface ComedyScene {
  readonly day: number;
  /** Minute of the day, 0 to 1439. */
  readonly minute: number;
  readonly actors: readonly ComedyActor[];
  readonly facts: readonly FlatFact[];
  readonly cleanliness: number;
  /**
   * Rent due, the landlord at the door, a player in a menu: no bit fires.
   * The caller says so; the engine does not guess.
   */
  readonly critical: boolean;
  /**
   * The player is still arriving (`COMEDY_TUNING.arrival`): the director does
   * not look, and does not roll. Left out by a caller with no such moment.
   */
  readonly arriving?: boolean;
}

/** The sim minute since day one began. */
export function sceneMinute(scene: Pick<ComedyScene, 'day' | 'minute'>): number {
  return scene.day * 1440 + scene.minute;
}

/** One part of a bit, as it goes to the clients. `docs/design/COMEDY-BEATS.md`. */
export interface ComedyStage {
  readonly runId: string;
  readonly bitId: string;
  readonly part: 'setup' | 'outcome' | 'callback';
  readonly directions: readonly StageDirection[];
  readonly choice?: {
    readonly chooserId: string;
    readonly options: readonly { readonly kind: ChoiceKind; readonly label: string }[];
    readonly timeoutMinutes: number;
  };
}

/** A bit that has started and is waiting on its choice. */
export interface BitRun {
  readonly runId: string;
  readonly bitId: string;
  readonly day: number;
  /** The absolute sim minute it started. */
  readonly startedAt: number;
  readonly cast: Readonly<Partial<Record<BitRole, string>>>;
  /** Everybody else awake in the flat: they react. */
  readonly bystanders: readonly string[];
  /** Characters by actor id, for the reactions. */
  readonly characters: Readonly<Record<string, CharacterId>>;
  /** How many times this culprit did it lately. Picks the sharper line. */
  readonly level: number;
  readonly chooserId: string;
  readonly chooserIsPlayer: boolean;
  readonly setup: ComedyStage;
  /** The generator the outcome rolls from, so the outcome is seeded too. */
  readonly rng: RngState;
}

/** What the answer did to the real game, with every role made an actor id. */
export interface ResolvedRipple {
  readonly needs: readonly {
    readonly who: string;
    readonly deltas: Partial<Record<NeedKey, number>>;
  }[];
  readonly bonds: readonly {
    readonly who: string;
    readonly toward: string;
    readonly warmth: number;
    readonly trust: number;
  }[];
  readonly grudges: readonly { readonly who: string; readonly about: string }[];
  readonly fondness: readonly { readonly who: string; readonly about: string }[];
  readonly cleanliness: number;
  readonly patience: number;
  /**
   * Real purchases for the caller to put through the real purse. A refused
   * one moves nothing, and only an accepted one earns a receipt chip.
   */
  readonly buys: readonly { readonly who: string; readonly buyableId: string }[];
  /** Real recipes for the caller to cook from the real larder. */
  readonly cooks: readonly { readonly who: string; readonly recipeId: string }[];
  readonly scars: readonly FlatScar[];
  readonly clearScars: readonly FlatScar[];
  readonly nicknames: readonly { readonly who: string; readonly name: string }[];
}

/** Everything needed to play a bit again, for Clip it. */
export interface ClipLog {
  readonly runId: string;
  readonly bitId: string;
  readonly seed: number;
  readonly startedAt: number;
  readonly cast: Readonly<Partial<Record<BitRole, string>>>;
  readonly choice: ChoiceKind;
  readonly landed: boolean;
  /** The exact messages the clients were sent, in order. */
  readonly stages: readonly ComedyStage[];
}
