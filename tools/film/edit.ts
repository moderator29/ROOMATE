/**
 * A film's cut as data: which shots, in what order, what is written over
 * them and what is heard. A film agent writes one module that exports
 * `EDIT: FilmEdit`; `join.ts` does the rest, on whole frames.
 */

import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { FPS, type Caption, type FilmShot, type SoundCue } from './shot.ts';

/** Words over the picture, besides the captions. Seconds into the piece they sit on. */
export interface Title {
  readonly t: number;
  readonly until: number;
  /**
   * `place`: lower left, a gold rule over it: "17:05", "Number 14".
   * `name`: a roommate's card, his colour beside it.
   * `line`: large, in the middle, alone: "Good morning."
   */
  readonly kind: 'place' | 'name' | 'line';
  readonly text: string;
  readonly under?: string;
  /** A `line` elsewhere than the middle: over a face or the thing it is about, it hides the joke. */
  readonly at?: 'high' | 'low';
  /** A character id, for `name`. */
  readonly who?: string;
}

export interface Cut {
  /** A shot of the list. */
  readonly shot: string;
  /** Seconds of the take that are used. Left out: the shot's own `cut`, or all of it. */
  readonly from?: number;
  readonly to?: number;
  /** Seconds it melts out of the piece before. Left out: a hard cut. */
  readonly melt?: number;
  /** One frame of the take, held as a photo print for this long, the lens pushing in slowly. */
  readonly print?: { readonly at: number; readonly seconds: number };
  /** The take is an upright phone, standing in the wide frame over a blurred frame of another shot. */
  readonly phoneOver?: PhoneOver;
  readonly titles?: readonly Title[];
  /** Sounds of this piece only, seconds into the piece; the shot's own come along by themselves. */
  readonly sounds?: readonly SoundCue[];
  /** The teller's words, seconds into the piece; they may run on over the next join, as his voice does. */
  readonly told?: readonly Caption[];
  /** Leaves the shot's own captions and sounds out of this piece. */
  readonly mute?: boolean;
}

/** A share that stays, or goes from the first to the second over the piece, eased. */
export type Share = number | readonly [number, number];

export interface PhoneOver {
  /** The shot behind the phone, and the second of it that is held there. */
  readonly shot: string;
  readonly at: number;
  /** The phone's height as a share of the frame's; over 1 it is cut off above and below. Left out: 0.94. */
  readonly high?: Share;
  /** Which height of the phone's screen is in the middle of the frame, 0 its top, 1 its foot. Left out: 0.5. */
  readonly middle?: Share;
}

/** A share as ffmpeg reckons it, on each frame `n` of a piece this long. */
export function shareOver(share: Share, length: number): string {
  if (typeof share === 'number') return share.toFixed(4);
  const [from, to] = share;
  const p = `min(1,n/${String(Math.max(1, length - 1))})`;
  return `(${from.toFixed(4)}+(${(to - from).toFixed(4)})*${p}*${p}*(3-2*${p}))`;
}

export interface FilmEdit {
  /** The file's name: `the-world`. */
  readonly name: string;
  readonly shots: readonly FilmShot[];
  readonly cuts: readonly Cut[];
  /** `synth:night` for the game's own written music, else a file like any sound's. */
  readonly music: readonly {
    readonly file: string;
    readonly t: number;
    readonly until?: number;
    /** Seconds into the piece of music it starts. */
    readonly from?: number;
    readonly gain?: number;
  }[];
  readonly end: {
    readonly seconds: number;
    readonly line: string;
    /** Somebody is still eating: seconds into the card at which a crumb lands on the name. */
    readonly crumb?: number;
    readonly sounds?: readonly SoundCue[];
  };
}

/** One piece of the film on whole frames. */
export interface Piece {
  readonly cut: Cut;
  readonly shot: FilmShot;
  /** Frames of the take, the last not included. */
  readonly from: number;
  readonly to: number;
  /** Frames it shares with the piece before, melting. */
  readonly melt: number;
  /** Where it starts in the film, its melt included. */
  readonly at: number;
  readonly length: number;
}

const frames = (seconds: number): number => Math.round(seconds * FPS);

/** Lays the pieces end to end. The end card starts where the last one ends. */
export function pieces(edit: FilmEdit): { readonly list: readonly Piece[]; readonly end: number } {
  const list: Piece[] = [];
  let at = 0;
  for (const cut of edit.cuts) {
    const shot = edit.shots.find((s) => s.id === cut.shot);
    if (shot === undefined) throw new Error(`${edit.name} cuts to ${cut.shot}, which is no shot`);
    const whole = frames(shot.seconds);
    const first = cut.print?.at ?? cut.from ?? shot.cut?.[0] ?? 0;
    const from = Math.min(whole - 1, frames(first));
    const to = cut.print === undefined ? frames(cut.to ?? shot.cut?.[1] ?? shot.seconds) : from + 1;
    const length = cut.print === undefined ? to - from : frames(cut.print.seconds);
    if (to > whole || length <= 0)
      throw new Error(`${edit.name}: ${cut.shot} has ${String(shot.seconds)} s, not that stretch`);
    const melt = list.length === 0 ? 0 : frames(cut.melt ?? 0);
    const before = list[list.length - 1];
    if (melt > 0 && before !== undefined && melt + before.melt > before.length)
      throw new Error(`${edit.name}: the melt into ${cut.shot} is longer than what is before it`);
    if (melt >= length) throw new Error(`${edit.name}: ${cut.shot} is shorter than its melt`);
    list.push({ cut, shot, from, to, melt, at: at - melt, length });
    at += length - melt;
  }
  return { list, end: at };
}

export interface Placed<T> {
  /** Seconds into the film. */
  readonly t: number;
  readonly until: number;
  readonly what: T;
}

/** Something said over a take, moved to the film's clock; cut off where its piece is. */
export function onFilm<T extends { readonly t: number; readonly until: number }>(
  piece: Piece,
  things: readonly T[],
): Placed<T>[] {
  if (piece.cut.print !== undefined) return [];
  const start = piece.at / FPS;
  const skip = piece.from / FPS;
  const last = (piece.at + piece.length) / FPS;
  return things.flatMap((what) => {
    const t = Math.max(start, start + what.t - skip);
    const until = Math.min(last, start + what.until - skip);
    return until - t < 0.2 ? [] : [{ t, until, what }];
  });
}

/**
 * Where the subject is across the wide frame at film time `t` of a piece that
 * starts `skip` seconds into its take, as an ffmpeg expression: straight
 * lines from mark to mark, still before the first and after the last.
 */
export function subjectX(
  marks: readonly { readonly t: number; readonly x: number }[],
  skip: number,
): string {
  let said = String(marks[marks.length - 1]?.x ?? 0.5);
  for (let i = marks.length - 2; i >= 0; i -= 1) {
    const mark = marks[i];
    const next = marks[i + 1];
    if (mark === undefined || next === undefined) continue;
    const slope = (next.x - mark.x) / Math.max(1e-6, next.t - mark.t);
    const since = `max(0,t+${skip.toFixed(4)}-${String(mark.t)})`;
    said = `if(lt(t+${skip.toFixed(4)},${String(next.t)}),${String(mark.x)}+${since}*${slope.toFixed(6)},${said})`;
  }
  return said;
}

export async function editFrom(file: string): Promise<FilmEdit> {
  const path = resolve(file);
  if (!existsSync(path)) throw new Error(`No edit at ${path}`);
  const { EDIT, SHOTS } = (await import(pathToFileURL(path).href)) as {
    EDIT?: FilmEdit;
    SHOTS?: readonly FilmShot[];
  };
  if (EDIT !== undefined) return EDIT;
  if (SHOTS === undefined) throw new Error(`${path} exports neither EDIT nor SHOTS`);
  /* No edit yet: the shots in their own order, to judge the story by. */
  return {
    name: 'rough',
    shots: SHOTS,
    cuts: SHOTS.map((shot) => ({ shot: shot.id })),
    music: [{ file: 'synth:night', t: 0, gain: -8 }],
    end: { seconds: 5, line: 'Your flat. Your roommates. Your problem.' },
  };
}
