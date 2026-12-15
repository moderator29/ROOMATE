/**
 * A staged scene: bits from the library chained into one piece of film,
 * with the cast fixed, the answers decided and the room blocked.
 *
 * The director (`packages/sim/src/comedy/director.ts`) is how bits happen in
 * play: cast from whoever is in, answered by a player or in character. A
 * scene is the same bits played on purpose, for a trailer, a gate review or
 * a tutorial, through the same engine: the setup, the answer, the reactions
 * and the ripple are the library's own and are never rewritten here. What a
 * scene adds is only what a director would: who plays whom, which answer,
 * whether it lands, a little business between the bits, and where in this
 * flat each place in the script is.
 */

import type { CharacterId } from '../characters.js';
import type { BitBeat, BitRole, ChoiceKind } from './types.js';

/** A place on the floor, in metres, and which way to face there (degrees, 0 is +Z). */
export interface StageMark {
  readonly x: number;
  readonly z: number;
  readonly facingDeg: number;
  /** Corners walked round on the way, in order, so nobody walks through the table. */
  readonly via?: readonly (readonly [number, number])[];
}

/** One bit of the scene. */
export interface SceneActDef {
  readonly bitId: string;
  /** Who plays each role, by character. A role left out is not cast. */
  readonly cast: Readonly<Partial<Record<BitRole, CharacterId>>>;
  /** The answer the chooser gives. */
  readonly choice: ChoiceKind;
  /** An excuse or a blame is rolled in play; here it is decided. */
  readonly outcome: 'landed' | 'flopped';
  /**
   * Who reacts once it is answered, by role. All of the cast when unset;
   * an empty list when the scene would rather not hear the same line twice.
   */
  readonly reactors?: readonly BitRole[];
  /** A breath before the act starts, after the one before, in milliseconds. */
  readonly gapMs: number;
  /** Business before the bit's own setup: somebody wanders in. Roles are this act's. */
  readonly lead?: readonly BitBeat[];
  /** Between the setup and the answer, where the choice sheet would be. */
  readonly interlude?: readonly BitBeat[];
  /** After the reactions: the tag. */
  readonly after?: readonly BitBeat[];
}

export interface SceneCastMember {
  readonly character: CharacterId;
  /** Where they are when the scene opens. */
  readonly start: StageMark;
}

export interface SceneScriptDef {
  readonly id: string;
  readonly title: string;
  readonly apartmentId: string;
  readonly day: number;
  /** Minute of the day the scene is set at. */
  readonly minute: number;
  /** The seed every act's generator is drawn from. */
  readonly seed: string;
  readonly cast: readonly SceneCastMember[];
  /**
   * Where each place the script names is, in this flat. Keyed by the spot
   * (`object:fridge`, `room:corridor`, `door`), and optionally by who is
   * going there (`object:table#gymbro`), which wins: two raccoons sent to
   * the table stand at its two ends, not in one another.
   */
  readonly marks: Readonly<Record<string, StageMark>>;
  /**
   * Where somebody walks in to when the script says they enter, by
   * character. An entrance is a step into the room from the doorway.
   */
  readonly entrances: Readonly<Partial<Record<CharacterId, StageMark>>>;
  readonly acts: readonly SceneActDef[];
}
