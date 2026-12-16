/**
 * The raccoon you were dealt, kept with the save.
 *
 * The founder's ruling (10 December, restated 16 December in DECISIONS): the
 * player does not pick a character, the game deals one. Until the hosted spin
 * is approved, the deal runs on this device with the same draw the server
 * will use (`packages/sim/src/spin/draw.ts`), and is stored here. When the
 * server's committed spin is live it replaces this one; nothing here claims
 * the server proved anything.
 *
 * Dealing also makes the raccoon the player's: the profile's character is
 * set from the deal, keeping the name, personality and build already chosen.
 */

import { create } from 'zustand';
import { z } from 'zod';
import { SPIN_RULES } from '@roomate/content';
import { characterIdSchema, type CharacterId } from '@roomate/shared';
import { useProfile } from './profile.ts';
import { reportSaveIssue } from './saveHealth.ts';

const STORAGE_KEY = 'roomate.deal.v1';

const hex = z.string().regex(/^[0-9a-f]{16,128}$/);

const dealSchema = z.object({
  characterId: characterIdSchema,
  secret: hex,
  clientSeed: hex,
  commitment: hex,
  /** Device time of the deal, in milliseconds. Only the re-spin wait reads it. */
  dealtAt: z.number().int().nonnegative(),
});
export type Deal = z.infer<typeof dealSchema>;

/** A stored deal, or null for nothing readable. */
export function parseDeal(stored: unknown): Deal | null {
  const result = dealSchema.safeParse(stored);
  return result.success ? result.data : null;
}

function read(): Deal | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === null ? null : parseDeal(JSON.parse(raw) as unknown);
  } catch {
    reportSaveIssue('unreadable');
    return null;
  }
}

function write(deal: Deal | null): void {
  try {
    if (deal === null) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(deal));
  } catch {
    reportSaveIssue('blocked');
  }
}

/** When a re-spin opens after a deal, in device milliseconds. */
export function respinOpensAt(deal: Deal): number {
  return deal.dealtAt + SPIN_RULES.respinWaitDays * 24 * 60 * 60 * 1000;
}

export interface DealStore {
  readonly deal: Deal | null;
  /** Keep a fresh deal and make that raccoon the player's. */
  readonly keep: (deal: Deal) => void;
  readonly reset: () => void;
}

function becomePlayer(characterId: CharacterId): void {
  const profile = useProfile.getState();
  profile.setIdentity({
    name: profile.name,
    characterId,
    personality: profile.personality,
    build: profile.build,
  });
}

export const useDeal = create<DealStore>((set) => ({
  deal: read(),
  keep: (deal) => {
    set({ deal });
    write(deal);
    becomePlayer(deal.characterId);
  },
  reset: () => {
    set({ deal: null });
    write(null);
  },
}));
