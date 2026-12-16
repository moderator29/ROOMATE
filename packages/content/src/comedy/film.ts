/**
 * A pitch film played as the game: reels of directed scenes with the real
 * interface over them, and a script of what the player's thumbs do.
 *
 * A reel is one page of the client (`apps/client/src/dev/film/`), so each
 * loads on its own and renders from its own clock. The film is the reels in
 * order; the capture script (`tools/render/film.ts`) walks them.
 *
 * Everything here is data. The thumbs press real controls, found by their
 * test ids, and anything that costs money goes through the sim's own
 * purchase rules from the counter the player taps: nothing on screen is a
 * number the film made up.
 */

import type { CharacterId } from '../characters.js';
import type { DirectedScene } from './directed.js';
import type { LineupDef } from './film1Lineup.js';
import type { ChoiceKind } from './types.js';

/** A thumb tap on a control, by its `data-testid`, at a moment of the reel. */
export interface FilmTap {
  readonly t: number;
  readonly target: string;
}

/** Typing into a field, one letter at a time, from `t` to `to`. */
export interface FilmTyping {
  readonly t: number;
  readonly to: number;
  /** The field's `data-testid`. */
  readonly target: string;
  readonly text: string;
}

/**
 * The left thumb on the stick, from `from` to `to`.
 *
 * Without `keys` it pushes the way the player's raccoon is walking, as the
 * camera sees it; with them it holds each tilt (x right, y down, -1 to 1)
 * from that key's moment, and the raccoon goes where the stick sends him.
 */
export interface FilmStick {
  readonly from: number;
  readonly to: number;
  readonly keys?: readonly { readonly t: number; readonly x: number; readonly y: number }[];
}

/** A post in the flat's group chat, from a roommate's phone. */
export interface FilmPost {
  readonly t: number;
  readonly from: CharacterId;
  readonly text: string;
}

/** The flat's group chat as the reel finds it, and what arrives in it. */
export interface FilmChat {
  readonly name: string;
  readonly members: readonly CharacterId[];
  readonly posts: readonly FilmPost[];
  /** Seconds a roommate shows as typing before each post lands. */
  readonly typingLead: number;
}

/** What the interface does over one reel. */
export interface ReelScript {
  /** The raccoon the player is. */
  readonly player: CharacterId;
  readonly day: number;
  /** The clock on the interface across the reel, minutes since midnight. */
  readonly minutes: readonly [number, number];
  /**
   * The clock at moments of the reel, minutes since midnight, in place of the
   * even run from `minutes`: a time-lapse spins it, a cut jumps it.
   */
  readonly clockKeys?: readonly { readonly t: number; readonly minute: number }[];
  /** Coins in the purse when the reel opens, minor units. */
  readonly purseMinor: number;
  /** The three meters, 0 to 100, as the reel opens and as it ends. */
  readonly meters: {
    readonly health: readonly [number, number];
    readonly hunger: readonly [number, number];
    readonly sanity: readonly [number, number];
  };
  /** The room name on the status chip, from each moment. */
  readonly rooms: readonly { readonly t: number; readonly name: string }[];
  /** Close-ups: the interface steps out of the way. */
  readonly closeUps: readonly { readonly from: number; readonly to: number }[];
  readonly taps: readonly FilmTap[];
  readonly typing: readonly FilmTyping[];
  readonly stick: readonly FilmStick[];
  readonly chat?: FilmChat;
}

/**
 * A held freeze: the scene clock stands still while the five answers are up,
 * the way the game holds the beat while the player chooses.
 */
export interface FilmHold {
  /** Scene seconds the freeze lands on. */
  readonly at: number;
  /** Film seconds it is held. */
  readonly seconds: number;
  /** The bit whose answers are offered (`bitById`). */
  readonly bit: string;
  /** The answer the thumb picks. */
  readonly answer: ChoiceKind;
}

/** A card: the motto at the head of the film, the title at its end. */
export interface FilmCard {
  readonly kind: 'open' | 'close';
  readonly lines: readonly string[];
}

export type FilmReel =
  | { readonly id: string; readonly seconds: number; readonly card: FilmCard }
  | { readonly id: string; readonly seconds: number; readonly lineup: LineupDef }
  | {
      readonly id: string;
      readonly seconds: number;
      /** Which set the reel plays on. */
      readonly set: 'flat' | 'grocer';
      readonly scene: DirectedScene;
      readonly script: ReelScript;
      /** The night look, lamps on. */
      readonly night: boolean;
      /** A freeze held on the answers, for a reel that plays a bit the player chooses in. */
      readonly hold?: FilmHold;
    }
  | {
      readonly id: string;
      readonly seconds: number;
      readonly set: 'street';
      readonly script: ReelScript;
      /** Where the ride starts, on the street plan, and which way he faces (radians). */
      readonly start: { readonly x: number; readonly z: number; readonly facing: number };
      readonly hour: number;
      /** When he gets on, and the camera behind him. */
      readonly mountAt: number;
    };

export interface PitchFilm {
  readonly id: string;
  readonly title: string;
  readonly motto: string;
  /** Comedy library entries it plays (`docs/founder/COMEDY-LIBRARY.md`). */
  readonly scenarios: readonly number[];
  readonly reels: readonly FilmReel[];
}

/** Where each reel starts in the film, seconds. */
export function reelStarts(film: PitchFilm): readonly number[] {
  const starts: number[] = [];
  let at = 0;
  for (const reel of film.reels) {
    starts.push(at);
    at += reel.seconds;
  }
  return starts;
}

/** The whole film's length, seconds. */
export function filmSeconds(film: PitchFilm): number {
  return film.reels.reduce((sum, reel) => sum + reel.seconds, 0);
}
