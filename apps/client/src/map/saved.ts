/**
 * Saved places: the destinations a player keeps a bookmark on.
 *
 * Per device, in localStorage, the same way first visits are kept. A saved id
 * that no longer names a destination is dropped when read, so the list can
 * never show a place the registry has lost.
 */

import { create } from 'zustand';

const STORAGE_KEY = 'roomate.map.saved';

function load(): readonly string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    /* Private browsing refuses storage; the list simply starts empty. */
    return [];
  }
}

function store(ids: readonly string[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids));
  } catch {
    /* Nothing to do: the bookmark still holds for this visit. */
  }
}

export interface SavedPlaces {
  readonly ids: readonly string[];
  readonly toggle: (id: string) => void;
  /** Another raccoon's bookmarks go with them (`wipeSave`). */
  readonly reset: () => void;
}

export const useSavedPlaces = create<SavedPlaces>((set, get) => ({
  ids: load(),
  toggle: (id) => {
    const ids = get().ids.includes(id)
      ? get().ids.filter((other) => other !== id)
      : [...get().ids, id];
    store(ids);
    set({ ids });
  },
  reset: () => {
    store([]);
    set({ ids: [] });
  },
}));
