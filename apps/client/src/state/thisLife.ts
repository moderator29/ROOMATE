/**
 * Which life this is: one mark for the raccoon being played, made when the
 * life starts.
 *
 * Day 1 comes round again when a player starts over, and the server's purse
 * does not start over with him. Anything asked of it under a day's number
 * therefore says which life the day was in, or the new raccoon's first day
 * is refused as the old one's.
 *
 * The mark is made here so that a life can start with no line. It is not the
 * life's id: the server gives the life one the first time it hears the mark,
 * and pays by that. A new life opens no more paid work, because the day's
 * limits belong to the purse.
 *
 * A raccoon who was here before lives were counted has no mark, which the
 * server reads as the purse's first life. The mark is part of the save, so it
 * goes with it to another device.
 */

import { create } from 'zustand';
import { purseLifeSchema } from '@roomate/shared';

const STORAGE_KEY = 'roomate.thislife.v1';
/** Any raccoon at all on this device: a life that began before this file did. */
const PROFILE_KEY = 'roomate.profile.v2';

export interface ThisLife {
  /** Null for a life older than the count: the purse's first. */
  readonly mark: string | null;
  /** A new raccoon: a new life. */
  readonly startOver: () => void;
}

function newMark(): string {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(8));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function begin(): string {
  const mark = newMark();
  try {
    window.localStorage.setItem(STORAGE_KEY, mark);
  } catch {
    // A browser that keeps nothing starts a new life each visit, as its save does.
  }
  return mark;
}

function read(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const kept = purseLifeSchema.safeParse(window.localStorage.getItem(STORAGE_KEY));
    if (kept.success) return kept.data;
    if (window.localStorage.getItem(PROFILE_KEY) !== null) return null;
  } catch {
    // Nothing can be read, so nothing was kept: a first visit.
  }
  return begin();
}

export const useThisLife = create<ThisLife>((set) => ({
  mark: read(),
  startOver: () => {
    set({ mark: begin() });
  },
}));

/** This life's mark, for whatever is asking the purse. */
export function lifeMark(): string | null {
  return useThisLife.getState().mark;
}
