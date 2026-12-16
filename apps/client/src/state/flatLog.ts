/**
 * The flat chat's memory.
 *
 * `hud/phone/flatThread.ts` sends a line only while the fact behind it
 * holds, which is right for sending and wrong for remembering: the rent nag
 * vanished the moment rent was paid, and the chat forgot its own history
 * (Lane F, wave 90). This keeps every line the thread has shown, by its
 * stable id, so the chat reads like a chat.
 */

import { create } from 'zustand';
import { z } from 'zod';

const STORAGE_KEY = 'roomate.flatlog.v1';

/** A week or two of a busy flat; older lines fall off the top. */
export const FLAT_LOG_KEPT = 80;

const lineSchema = z.object({
  id: z.string().min(1).max(160),
  from: z.string().min(1).max(40),
  text: z.string().min(1).max(400),
  minute: z.number().int().min(0).max(1439),
  day: z.number().int().min(1),
});

export type FlatLogLine = z.infer<typeof lineSchema>;

const logSchema = z.array(lineSchema).max(FLAT_LOG_KEPT);

export function parseFlatLog(stored: unknown): readonly FlatLogLine[] {
  const result = logSchema.safeParse(stored);
  return result.success ? result.data : [];
}

function read(): readonly FlatLogLine[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === null ? [] : parseFlatLog(JSON.parse(raw) as unknown);
  } catch {
    /* Storage refused or half written: an empty chat, never a crash. */
    return [];
  }
}

function write(lines: readonly FlatLogLine[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  } catch {
    /* Nothing worth saying in front of a player. */
  }
}

/** The kept lines plus any new ones, oldest first, capped. */
export function keepLines(
  kept: readonly FlatLogLine[],
  shown: readonly FlatLogLine[],
): readonly FlatLogLine[] {
  const known = new Set(kept.map((line) => line.id));
  const fresh = shown.filter((line) => !known.has(line.id));
  if (fresh.length === 0) return kept;
  return [...kept, ...fresh]
    .sort((a, b) => a.day - b.day || a.minute - b.minute)
    .slice(-FLAT_LOG_KEPT);
}

interface FlatLogStore {
  readonly lines: readonly FlatLogLine[];
  readonly keep: (shown: readonly FlatLogLine[]) => void;
  readonly reset: () => void;
}

export const useFlatLog = create<FlatLogStore>((set, get) => ({
  lines: read(),
  keep: (shown) => {
    const lines = keepLines(get().lines, shown);
    if (lines === get().lines) return;
    set({ lines });
    write(lines);
  },
  reset: () => {
    set({ lines: [] });
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* Already gone, or never allowed. */
    }
  },
}));
