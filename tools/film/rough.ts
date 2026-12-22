/**
 * A rough film from stills: every piece is as long as it will be, with its
 * words, voices and music, and in place of the take the stills nearest in
 * time, each pushed in slowly. For judging story and pace before anything
 * is filmed; the corner says what it is, so nobody takes it for the film.
 */

import { existsSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Piece } from './edit.ts';
import { FPS } from './shot.ts';
import type { Size } from './studio.ts';

const FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf';
/** How much closer the lens is at a piece's end, and never more than this. */
const PUSH_A_SECOND = 0.008;
const MOST_PUSH = 0.05;

export interface Still {
  readonly file: string;
  /** Seconds into the shot. */
  readonly t: number;
}

/** A shot's stills as `still.ts` names them, in time order; a later folder replaces an earlier one whole. */
export function stillsOf(shot: string, folders: readonly string[], upright: boolean): Still[] {
  const named = new RegExp(`^${shot}${upright ? '-upright' : ''}-(\\d+\\.\\d+)s\\.jpg$`);
  let found: Still[] = [];
  for (const folder of folders) {
    if (!existsSync(folder)) throw new Error(`No stills folder ${folder}`);
    const here = readdirSync(folder).flatMap((name) => {
      const t = named.exec(name)?.[1];
      return t === undefined ? [] : [{ file: join(resolve(folder), name), t: Number(t) }];
    });
    if (here.length > 0) found = here.sort((a, b) => a.t - b.t);
  }
  return found;
}

/** Which still is up for how many frames: each until half way to the next. */
export function shares(
  stills: readonly Still[],
  from: number,
  length: number,
): { readonly still: Still; readonly frames: number }[] {
  const out: { still: Still; frames: number }[] = [];
  for (let i = 0; i < length; i += 1) {
    const t = (from + i) / FPS;
    let best = stills[0];
    for (const still of stills)
      if (best !== undefined && Math.abs(still.t - t) < Math.abs(best.t - t)) best = still;
    if (best === undefined) return [];
    const last = out[out.length - 1];
    if (last?.still === best) last.frames += 1;
    else out.push({ still: best, frames: 1 });
  }
  return out;
}

/** The ffmpeg inputs and graph of one piece; its picture comes out as `[v]`. */
export function roughPiece(
  piece: Piece,
  stills: readonly Still[],
  size: Size,
): { readonly inputs: string[]; readonly graph: string } {
  const { width, height } = size;
  const box = `${String(width)}x${String(height)}`;
  const mark = (text: string, y: string, large: boolean): string =>
    `drawtext=fontfile=${FONT}:text='${text}':fontsize=h/${large ? '18' : '42'}:fontcolor=white@0.8:x=${large ? '(w-text_w)/2' : 'w-text_w-h/40'}:y=${y}:shadowcolor=black@0.7:shadowx=1:shadowy=1`;
  const parts = shares(stills, piece.from, piece.length);
  if (parts.length === 0)
    return {
      inputs: ['-f', 'lavfi', '-i', `color=c=0x23262e:s=${box}:r=${String(FPS)}`],
      graph: `[0:v]${mark(piece.shot.id, '(h-text_h)/2', true)},${mark('no still yet', 'h/40', false)},format=rgba[v]`,
    };
  const rate = Math.min(PUSH_A_SECOND, (MOST_PUSH * FPS) / piece.length) / FPS;
  let done = 0;
  const graph = parts.map(({ frames }, i) => {
    const z = `1+${rate.toFixed(6)}*(on+${String(done)})`;
    done += frames;
    /* Drawn larger first: a slow push on whole pixels trembles. */
    return `[${String(i)}:v]scale=${String(width * 3)}:${String(height * 3)}:force_original_aspect_ratio=decrease,pad=${String(width * 3)}:${String(height * 3)}:(ow-iw)/2:(oh-ih)/2:color=0x0f1012,zoompan=z='${z}':x='(iw-iw/zoom)/2':y='(ih-ih/zoom)/2':d=${String(frames)}:s=${box}:fps=${String(FPS)},setsar=1,format=rgba[s${String(i)}]`;
  });
  const all = parts.map((_, i) => `[s${String(i)}]`).join('');
  graph.push(
    `${all}concat=n=${String(parts.length)}:v=1:a=0,${mark('rough cut from stills', 'h/40', false)}[v]`,
  );
  return { inputs: parts.flatMap(({ still }) => ['-i', still.file]), graph: graph.join(';') };
}
