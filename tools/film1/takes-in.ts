/**
 * Takes filmed elsewhere and cut into Film 1 (the physical-actions lane's
 * new places): how one is declared, and the reader the cut and the mix use.
 *
 * A take is two files in `docs/films/takes/film1/`, named for its slot
 * (`MEET_TAKE_SLOTS`: bedroom, laundry, landlord, stairwell, street, roof):
 *
 *   <slot>.mp4   the picture: 30 fps, 1920x1080 (1280x720 accepted, scaled),
 *                H.264 yuv420p, no sound, no captions, no titles. Its length
 *                is the slot's (`MEET_SETS`) to within a frame; a short take
 *                holds its last frame, a long one is cut at the slot's end.
 *   <slot>.json  what happens in it, in seconds from the take's first frame:
 *
 *   {
 *     "slot": "laundry",
 *     "seconds": 18.0,
 *     "lines": [{ "id": "F1-40", "at": 2.1 }],
 *     "cues": [{ "at": 9.4, "sound": "crash" }],
 *     "title": { "at": 0.6, "place": "Laundry nook", "detail": "Flat 3B · 12:10" }
 *   }
 *
 * `lines` are voiced takes from `assets/library/voiceover/` by id (mouths
 * moved from `/assets/voiceover/lips.json` at the same seconds); the mix
 * plays them there and the page captions them. `cues` are sounds by file
 * name (without extension) in `apps/client/public/assets/audio/`, or a new
 * licensed file logged in `ASSETS.csv`. `title` is optional: the page draws
 * the family's lower-left card. Thumbs and the HUD, when a take has them,
 * are in the picture.
 */

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export const TAKES_DIR = 'docs/films/takes/film1';

export interface TakeLine {
  readonly id: string;
  readonly at: number;
}

export interface TakeCue {
  readonly at: number;
  readonly sound: string;
  /** Under the usual 0.6, for a sound that must stay soft. */
  readonly gain?: number;
}

export interface TakeTitle {
  readonly at: number;
  readonly place: string;
  readonly detail: string;
}

export interface TakeIn {
  readonly slot: string;
  readonly seconds: number;
  readonly lines: readonly TakeLine[];
  readonly cues: readonly TakeCue[];
  readonly title: TakeTitle | null;
  /** The picture, when it has arrived. */
  readonly video: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function numberAt(record: Record<string, unknown>, key: string, where: string): number {
  const value = record[key];
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new Error(`${where}: "${key}" must be a number of seconds.`);
  }
  return value;
}

function stringAt(record: Record<string, unknown>, key: string, where: string): string {
  const value = record[key];
  if (typeof value !== 'string' || value.length === 0) {
    throw new Error(`${where}: "${key}" must be text.`);
  }
  return value;
}

/** Reads and checks one slot's take; null when nothing has been delivered for it. */
export function readTake(root: string, slot: string): TakeIn | null {
  const file = join(root, TAKES_DIR, `${slot}.json`);
  if (!existsSync(file)) return null;
  const raw: unknown = JSON.parse(readFileSync(file, 'utf8'));
  if (!isRecord(raw)) throw new Error(`${file}: not an object.`);
  if (raw['slot'] !== slot) throw new Error(`${file}: "slot" must be "${slot}".`);
  const list = (key: string): readonly Record<string, unknown>[] => {
    const value = raw[key] ?? [];
    if (!Array.isArray(value) || !value.every(isRecord)) {
      throw new Error(`${file}: "${key}" must be a list.`);
    }
    return value;
  };
  const title = raw['title'];
  const video = join(root, TAKES_DIR, `${slot}.mp4`);
  return {
    slot,
    seconds: numberAt(raw, 'seconds', file),
    lines: list('lines').map((l) => ({ id: stringAt(l, 'id', file), at: numberAt(l, 'at', file) })),
    cues: list('cues').map((c) => ({
      at: numberAt(c, 'at', file),
      sound: stringAt(c, 'sound', file),
      ...(typeof c['gain'] === 'number' ? { gain: c['gain'] } : {}),
    })),
    title: isRecord(title)
      ? {
          at: numberAt(title, 'at', file),
          place: stringAt(title, 'place', file),
          detail: stringAt(title, 'detail', file),
        }
      : null,
    video: existsSync(video) ? video : null,
  };
}
