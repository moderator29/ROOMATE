/**
 * A film's shots as data. A film agent writes these and nothing else about
 * rendering: a module that exports `SHOTS: readonly FilmShot[]`.
 */

import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { WorldMove } from '../../packages/content/src/film/worldTour.ts';
import type { Grade } from './grade.ts';
import type { FilmPlayer } from './player.ts';
import type { StillSpec } from '../../apps/client/src/stills/stillStage.ts';

export const FPS = 24;

/** Something a hand does during the shot, by touch, for real. Seconds into the shot. */
export type Hand =
  /** The thumb comes in, presses at `t`, lifts. `on` is a CSS selector, `at` a place as a share of the frame. */
  | {
      readonly kind: 'tap';
      readonly t: number;
      readonly on?: string;
      readonly at?: readonly [number, number];
      /** Held down this long, seconds. */
      readonly hold?: number;
      /** A tap nobody sees a thumb for. */
      readonly unseen?: boolean;
    }
  /** The thumb rests on the stick and leans: right and down, each -1 to 1. */
  | {
      readonly kind: 'stick';
      readonly t: number;
      readonly until: number;
      readonly lean: readonly [number, number];
    }
  /** A finger drags across the frame, eased: the map, a list, the camera. Shares of the frame. */
  | {
      readonly kind: 'drag';
      readonly t: number;
      readonly until: number;
      readonly from: readonly [number, number];
      readonly to: readonly [number, number];
    }
  | { readonly kind: 'key'; readonly t: number; readonly until: number; readonly key: string };

export interface Caption {
  readonly t: number;
  readonly until: number;
  /** A character id, for the name and its colour; left out for the narrator. */
  readonly who?: string;
  readonly text: string;
  /** In the top third instead, when a face is low in the frame. */
  readonly high?: boolean;
}

export interface SoundCue {
  readonly t: number;
  /** A file from the repository root, or a name under `apps/client/public/assets/audio` with no ending. */
  readonly file: string;
  /** Decibels, 0 as recorded. */
  readonly gain?: number;
  /** Loops under the whole shot. */
  readonly bed?: boolean;
  /** A voice: the music and the beds duck under it. */
  readonly voice?: boolean;
}

/** The upright 9:16 version of a shot. */
export interface Upright {
  /** A lens of its own: the best answer. */
  readonly move?: WorldMove;
  readonly at?: (t: number) => StillSpec;
  /**
   * Or where the subject is across the wide frame, 0 left to 1 right, over
   * time: the upright version is then cut out of the wide take.
   */
  readonly subject?: readonly { readonly t: number; readonly x: number }[];
}

export interface FilmShot {
  readonly id: string;
  /**
   * `empty`: the place and its own life, no player, no interface.
   * `acted`: the photographer's stage: `at(t)` stands the lens and the cast.
   * `play`: the real game, its interface and the hand.
   * `set`: a page with `window.roomateFilm`; `from` is the take's first second on it.
   */
  readonly stage: 'empty' | 'acted' | 'play' | 'set';
  /** The page and its query, e.g. `index.html` and `play&at=square&debug=1&hour=18.4`. */
  readonly page: string;
  readonly query: string;
  readonly seconds: number;
  /** The lens for `empty`, `play` and `set`; left out, the page's own camera has it. */
  readonly move?: WorldMove;
  /** The lens and the cast for `acted`: a pure function of the shot's seconds. */
  readonly at?: (t: number) => StillSpec;
  readonly from?: number;
  /** The world runs this long, unseen, before the first frame: people reach their places. */
  readonly lead?: number;
  /** Drawn once and left for three seconds before it is filmed: far ground takes its snow only after it was seen. */
  readonly warm?: boolean;
  /** The lead runs on until a cyclist rides into this piece of street: metres east and south, from and to. */
  readonly meet?: { readonly x: readonly [number, number]; readonly z: readonly [number, number] };
  /** The page's own HTML in the picture. Left out: only in `play`. */
  readonly html?: boolean;
  /**
   * The page's width in CSS pixels, for `play`: a small number makes the
   * interface large. Left out: 960 for the film, 432 upright.
   */
  readonly across?: number;
  /** Who is played, and what is in the purse. Left out: the Boss, 4,000 Coins. */
  readonly player?: FilmPlayer;
  readonly hands?: readonly Hand[];
  readonly captions?: readonly Caption[];
  readonly sounds?: readonly SoundCue[];
  readonly upright?: Upright;
  /** Nothing moves in it, on purpose: a take that stands still is then no fault. */
  readonly held?: boolean;
  /** One even grade over the whole frame, laid on at the join and on stills (`grade.ts`). */
  readonly grade?: Grade;
  /** Seconds used in the cut, when not the whole take. */
  readonly cut?: readonly [number, number];
}

export async function shotsFrom(file: string): Promise<readonly FilmShot[]> {
  const path = resolve(file);
  if (!existsSync(path)) throw new Error(`No shot list at ${path}`);
  const loaded = (await import(pathToFileURL(path).href)) as {
    SHOTS?: readonly FilmShot[];
  };
  if (loaded.SHOTS === undefined) throw new Error(`${path} exports no SHOTS`);
  const seen = new Set<string>();
  for (const shot of loaded.SHOTS) {
    if (seen.has(shot.id)) throw new Error(`Two shots are called ${shot.id}`);
    if (!/^[a-z0-9-]+$/.test(shot.id)) throw new Error(`Shot id ${shot.id}: a-z, 0-9 and - only`);
    if ((shot.stage === 'acted') !== (shot.at !== undefined))
      throw new Error(`${shot.id}: an acted shot, and only an acted shot, has at(t)`);
    seen.add(shot.id);
  }
  return loaded.SHOTS;
}

const EXTRA: Readonly<Record<FilmShot['stage'], string>> = {
  empty: '&film=world&shot=handed',
  acted: '&film=still',
  play: '',
  set: '&step&filmhold=1',
};

/** The address a shot opens; shots with the same one share a loaded page. */
export function placeOf(shot: FilmShot): string {
  const [query = '', hash] = shot.query.split('#');
  /* The game's own street is opened by a developer's address, which names who plays. */
  const who =
    shot.stage === 'play' && shot.player !== undefined ? `&character=${shot.player.id}` : '';
  return `${shot.page}?${query}${EXTRA[shot.stage]}${who}${hash === undefined ? '' : `#${hash}`}`;
}
