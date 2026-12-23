/**
 * A directed scene: a comedy bit blocked by hand, beat by beat, for the
 * home camera to film (the founder's pitch videos, cutscenes).
 *
 * The engine's bits (`types.ts`) name roles and are cast at run time; a
 * directed scene names the raccoons, where each one stands, and when, so
 * the timing of every hold and every line is the director's. It is pure
 * data: the client stages it (`apps/client/src/comedy/directed/`) as a
 * function of the scene clock, so a frame looks the same however it was
 * reached.
 */

import type { InteriorObjectDef } from '../apartment/types.js';
import type { CharacterId } from '../characters.js';
import type { CharacterClip } from '../clips/authored.js';
import type { HandTool } from '../clips/handTools.js';
import type { Expression } from '../face/expressions.js';
import type { AnimHint, GestureKind } from '../interactions.js';
import type { SpeechTone } from '../speech.js';
import type { CueHit } from './soundCues.js';
import type { CatClip } from '../pet/look.js';

/** A point on the floor plan, in metres: x, then z. */
export type PlanPoint = readonly [number, number];

/** One stretch of one raccoon's time: standing somewhere, or walking a path. */
export interface Blocking {
  /** Seconds from the start of the scene. */
  readonly from: number;
  readonly to: number;
  /** Where he stands, or the path he walks over the beat at an even pace. */
  readonly at?: PlanPoint;
  readonly path?: readonly PlanPoint[];
  /**
   * The path is a working move, not a walk: he edges along it at an even
   * pace while `clip` plays (a sweeper following his broom), facing as
   * `facing` or `look` says.
   */
  readonly working?: true;
  /** Degrees, 0 is +z, while standing. A walk faces its own way. */
  readonly facing?: number;
  /** Stand facing another raccoon (by id) or a point, in place of `facing`. */
  readonly look?: CharacterId | PlanPoint;
  /**
   * Where his face is, in metres, when it matters: his head goes there and
   * stays there, whatever the clip does with it. Left out, it is the clip's.
   */
  readonly eyes?: readonly [x: number, y: number, z: number];
  readonly action?: AnimHint;
  /** A performance clip; a raccoon without it plays his action or idle. */
  readonly clip?: CharacterClip;
  /** Played when the raccoon's model has no `clip` (a life clip most carry). */
  readonly fallback?: CharacterClip;
  readonly expression?: Expression;
  /** A small procedural gesture, played once from the start of the beat. */
  readonly gesture?: GestureKind;
  /** The id of the flat object he is sitting on (or lying on, with `restPose`). */
  readonly rest?: string;
  /** How he rests on `rest`: sitting unless a beat says lying. */
  readonly restPose?: 'sit' | 'lie';
  /** Which place on a long seat or bed, from one end (a sofa holds two). */
  readonly seat?: number;
  /** Catalogue lines in his hands. */
  readonly carry?: readonly string[];
  /** What a pick-up closes his paw on (`PICKED_UP`): the sock, the post. */
  readonly held?: HandTool;
  /** Sauce round his mouth, 0 to 1 (`FaceDials.sauce`): the evidence. */
  readonly sauce?: number;
  /** Crumbs on his chin, 0 to 1 (`Motion.crumbs`). He has not noticed. */
  readonly crumbs?: number;
  /** Still eating: the jaw works, with nothing in his paws to explain it. */
  readonly chews?: true;
}

/** A line said over a raccoon's head, as a bubble. */
export interface DirectedLine {
  readonly who: CharacterId;
  readonly from: number;
  readonly to: number;
  readonly text: string;
  readonly tone: SpeechTone;
}

/** A door the scene opens and shuts (a fridge, a cupboard), by object id. */
export interface DoorCue {
  readonly objectId: string;
  /** Seconds it starts to open, and starts to shut. */
  readonly opens: number;
  readonly shuts: number;
}

/** A thing on a surface that is there until somebody takes it. */
export interface SceneProp {
  readonly id: string;
  readonly kind: 'pizza-box' | 'pizza-slice' | 'cereal-box' | 'empty-bowl' | 'cereal-crumbs';
  readonly at: readonly [number, number, number];
  /** Degrees about y. */
  readonly turn: number;
  /** Somewhere else from a moment on, across a cut: the last one that has begun holds. */
  readonly moves?: readonly {
    readonly from: number;
    readonly at: readonly [number, number, number];
    readonly turn: number;
  }[];
  /** Upright, for a box that is otherwise on its side. */
  readonly standing?: true;
  /** A name on it, on a strip of paper. */
  readonly label?: string;
  /** Seconds it is picked up; left out, it stays. */
  readonly takenAt?: number;
}

/** Where the home camera is at a moment: what it looks at, and from where. */
export interface ShotKey {
  readonly t: number;
  /**
   * What it looks at. With `follow`, this is an offset from that raccoon's
   * feet instead, so the camera keeps him in frame wherever he walks.
   */
  readonly target: readonly [number, number, number];
  /** The raccoon the camera follows (the player's), by id. */
  readonly follow?: CharacterId;
  /** Degrees round from +z. */
  readonly azimuth: number;
  /** Degrees above level. */
  readonly pitch: number;
  /** Metres from the target. */
  readonly distance: number;
  /** Degrees the lens sees, top to bottom. The home camera's own, unless it says. */
  readonly fov?: number;
  /** A hard cut to this key: the glide before it holds, and starts again here. */
  readonly cut?: boolean;
}

export interface DirectedScene {
  readonly id: string;
  readonly title: string;
  /** The comedy library entries it plays (`docs/founder/COMEDY-LIBRARY.md`). */
  readonly scenarios: readonly number[];
  readonly seconds: number;
  /** The clock hour it is lit at. */
  readonly hour: number;
  readonly cast: readonly {
    readonly id: CharacterId;
    readonly blocking: readonly Blocking[];
  }[];
  readonly lines: readonly DirectedLine[];
  readonly doors: readonly DoorCue[];
  readonly props: readonly SceneProp[];
  /** What is in the fridge tonight, by catalogue id. */
  readonly fridge: readonly string[];
  /** What the room has in it tonight, beyond the flat's own furniture. */
  readonly dressing: readonly InteriorObjectDef[];
  /**
   * The flat's own objects taken off the set for this scene, by id: the ones
   * that would stand in the middle of the blocking. A dressing piece can put
   * the same thing back somewhere out of the way.
   */
  readonly struck: readonly string[];
  readonly camera: readonly ShotKey[];
  /** Sounds at moments of their own, beyond what the blocking makes (an alarm, a till). */
  readonly cues?: readonly CueHit[];
  /** Tuesday, if she is in the scene: still, in one place, turning to watch one of the cast. */
  readonly witness?: SceneWitness;
}

/** The cat on her perch for a whole scene, her eyes on one raccoon. */
export interface SceneWitness {
  /** Where she sits: x, the height of the surface under her, z. */
  readonly at: readonly [number, number, number];
  readonly clip: CatClip;
  /** Whom she stares at, wherever his blocking takes him. */
  readonly watches: CharacterId;
  /** Seconds she jumps up onto her perch, off camera; left out, she is there all along. */
  readonly from?: number;
}
