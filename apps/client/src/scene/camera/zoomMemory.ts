/**
 * The player's own zoom, kept between rooms and between sessions.
 *
 * The rig is mounted afresh in every place, and it used to start each one
 * at the place's default: pinch in at home, walk into the hall, and the
 * camera was back where it started. What he chose is his until he changes
 * it. Indoors and out of doors are two cameras and keep one each.
 *
 * Storage may be missing or refuse (a private window): then the zoom is
 * kept for the visit and not beyond it.
 */

import { CAMERA_MEMORY } from '@roomate/content';

export type ZoomPlace = 'indoors' | 'outdoors';

type Memory = Partial<Record<ZoomPlace, number>>;

interface Store {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

function browserStore(): Store | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

let loaded: Memory | null = null;

function parse(raw: string | null): Memory {
  if (raw === null) return {};
  try {
    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) return {};
    const memory: Memory = {};
    for (const place of ['indoors', 'outdoors'] as const) {
      const position: unknown = (value as Record<string, unknown>)[place];
      if (typeof position === 'number' && Number.isFinite(position)) memory[place] = position;
    }
    return memory;
  } catch {
    return {};
  }
}

function memory(store: Store | null): Memory {
  if (loaded !== null) return loaded;
  let raw: string | null = null;
  try {
    raw = store?.getItem(CAMERA_MEMORY.storageKey) ?? null;
  } catch {
    raw = null;
  }
  loaded = parse(raw);
  return loaded;
}

/** The zoom he last chose for this kind of place, or null if he never chose one. */
export function rememberedZoom(
  place: ZoomPlace,
  store: Store | null = browserStore(),
): number | null {
  return memory(store)[place] ?? null;
}

/** Keep the zoom he has come to rest at. Writes only when it has really changed. */
export function rememberZoom(
  place: ZoomPlace,
  position: number,
  store: Store | null = browserStore(),
): void {
  const now = memory(store);
  const before = now[place];
  if (before !== undefined && Math.abs(before - position) < 0.01) return;
  now[place] = Math.round(position * 1000) / 1000;
  try {
    store?.setItem(CAMERA_MEMORY.storageKey, JSON.stringify(now));
  } catch {
    /* Kept for this visit only. */
  }
}

/** For tests, which must not inherit what the test before them chose. */
export function forgetZoom(): void {
  loaded = null;
}
