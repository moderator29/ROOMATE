/**
 * Outfits you have kept, and putting one back on.
 *
 * The directive asks for saved outfits. The equipment model already held the
 * hard half — a thing you own is a line, a line knows its slot, the raccoon
 * wears the lines marked `worn` — so what was missing was only the note: a
 * record of which things were on, under a name, that survives a reload.
 *
 * It owns no rule. `planOutfit` in `packages/sim/src/wardrobe/outfit.ts`
 * works out the moves, and this carries them out through `useThings`, which
 * is the one place a thing changes hands. Wearing an outfit is therefore the
 * same set of moves a player could make by hand, in one tap, and the world
 * hears about it the same way.
 *
 * **Nothing is invented to fill a gap.** A note written last week can name a
 * cap you have since sold. Everything still owned goes on, the rest of the
 * slots are left bare, and the screen is told exactly what was missing — the
 * founder's standing rule is that a screen never pretends, and quietly
 * substituting another hat would be exactly that.
 */

import { create } from 'zustand';
import { z } from 'zod';
import {
  OUTFIT_BARE_SLOTS,
  OUTFIT_TUNING,
  WEAR_SLOTS,
  nextOutfitName,
  refiled,
  slotFor,
  type Outfit,
  type WearSlot,
} from '@roomate/content';
import { changesAnything, planOutfit, wornOutfit, type MissingWear } from '@roomate/sim';
import { useThings } from './things.ts';

const STORAGE_KEY = 'roomate.outfits.v1';

/** One kept look. */
export interface SavedOutfit {
  /** Unique within the list, and ordered. Not random. */
  readonly id: number;
  readonly name: string;
  readonly outfit: Outfit;
}

export interface PersistedOutfits {
  readonly outfits: readonly SavedOutfit[];
  readonly nextId: number;
}

const EMPTY: PersistedOutfits = { outfits: [], nextId: 1 };

const outfitSchema = z.object({
  id: z.number().int().min(1),
  name: z.string().min(1).max(OUTFIT_TUNING.longestName),
  outfit: z.record(z.string().min(1).max(20), z.string().min(1).max(60)),
});

const savedSchema = z.object({
  outfits: z.array(outfitSchema).max(OUTFIT_TUNING.most).default([]),
  nextId: z.number().int().min(1).default(1),
});

/**
 * Read what was stored, keeping only slots that exist.
 *
 * A save written by an older build can name a slot this one has never heard
 * of, and `zod` cannot know the slot list. Dropping the unknown keys here
 * means the rest of the outfit still goes on, rather than one stale key
 * throwing away a look the player spent coins on.
 */
export function parseOutfits(stored: unknown): PersistedOutfits {
  const result = savedSchema.safeParse(stored);
  if (!result.success) return EMPTY;
  const outfits: SavedOutfit[] = [];
  for (const entry of result.data.outfits) {
    const outfit: Partial<Record<WearSlot, string>> = {};
    for (const slot of WEAR_SLOTS) {
      const itemId = entry.outfit[slot];
      if (itemId !== undefined) outfit[slot] = itemId;
    }
    outfits.push({ id: entry.id, name: entry.name, outfit: refiled(outfit) });
  }
  const highest = outfits.reduce((top, entry) => Math.max(top, entry.id), 0);
  return { outfits, nextId: Math.max(result.data.nextId, highest + 1) };
}

function read(): PersistedOutfits {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return EMPTY;
    return parseOutfits(JSON.parse(raw) as unknown);
  } catch {
    /* Private browsing refuses storage, and a half-written key cannot be
       parsed. An unreadable list is an empty one; it is never a crash. */
    return EMPTY;
  }
}

function write(next: PersistedOutfits): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* Nothing to do and nothing worth saying in front of a player. */
  }
}

/** Why a save or a wearing did not happen. The screen prints the reason. */
export type OutfitRefusal = 'bare' | 'full' | 'gone' | 'unknown' | 'name';

export interface Kept {
  readonly ok: true;
  readonly outfit: SavedOutfit;
}

export interface Worn {
  readonly ok: true;
  /** Named by the outfit and no longer owned. Empty when all of it went on. */
  readonly missing: readonly MissingWear[];
  /** Whether anything actually moved, so a screen is silent about a no-op. */
  readonly moved: boolean;
}

export type OutfitResult = Kept | { readonly ok: false; readonly reason: OutfitRefusal };
export type WearResult = Worn | { readonly ok: false; readonly reason: OutfitRefusal };

export interface OutfitsStore extends PersistedOutfits {
  /** Keep what the raccoon has on now, under the next free name. */
  readonly keep: () => OutfitResult;
  /** Put one back on: everything still owned, the rest of the slots bare. */
  readonly wear: (id: number) => WearResult;
  /** Give one a new name. Trimmed; an empty name is refused, not stored. */
  readonly rename: (id: number, name: string) => OutfitResult;
  /** Drop the note. The clothes stay owned. */
  readonly forget: (id: number) => void;
  readonly reset: () => void;
}

export const useOutfits = create<OutfitsStore>((set, get) => {
  const land = (next: PersistedOutfits): void => {
    set(next);
    write(next);
  };

  return {
    ...read(),

    keep: () => {
      /* Kept barefoot: shoes are that day's choice, never part of the look. */
      const outfit: Partial<Record<WearSlot, string>> = {
        ...wornOutfit(useThings.getState().inventory),
      };
      for (const slot of OUTFIT_BARE_SLOTS) delete outfit[slot];
      if (Object.keys(outfit).length === 0) return { ok: false, reason: 'bare' };

      const { outfits, nextId } = get();
      if (outfits.length >= OUTFIT_TUNING.most) return { ok: false, reason: 'full' };

      const kept: SavedOutfit = {
        id: nextId,
        name: nextOutfitName(outfits.map((entry) => entry.name)),
        outfit,
      };
      land({ outfits: [...outfits, kept], nextId: nextId + 1 });
      return { ok: true, outfit: kept };
    },

    wear: (id) => {
      const saved = get().outfits.find((entry) => entry.id === id);
      if (saved === undefined) return { ok: false, reason: 'unknown' };

      const things = useThings.getState();
      const plan = planOutfit(things.inventory, saved.outfit);
      if (plan.putOn.length === 0 && plan.keep.length === 0 && plan.missing.length > 0) {
        return { ok: false, reason: 'gone' };
      }

      /*
       * Take off before putting on. A slot the outfit leaves bare is cleared
       * first so the bag never holds two things from one slot at once, and
       * `putOn` then does its own swap for the slots that are changing.
       */
      for (const slot of plan.takeOff) things.takeOff(slot);
      for (const lineId of plan.putOn) things.putOn(lineId);

      return { ok: true, missing: plan.missing, moved: changesAnything(plan) };
    },

    rename: (id, name) => {
      const trimmed = name.trim().slice(0, OUTFIT_TUNING.longestName);
      if (trimmed === '') return { ok: false, reason: 'name' };

      const { outfits, nextId } = get();
      const saved = outfits.find((entry) => entry.id === id);
      if (saved === undefined) return { ok: false, reason: 'unknown' };

      const renamed: SavedOutfit = { ...saved, name: trimmed };
      land({
        outfits: outfits.map((entry) => (entry.id === id ? renamed : entry)),
        nextId,
      });
      return { ok: true, outfit: renamed };
    },

    forget: (id) => {
      const { outfits, nextId } = get();
      land({ outfits: outfits.filter((entry) => entry.id !== id), nextId });
    },

    reset: () => {
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* Nothing to do. The list below is cleared either way. */
      }
      set(EMPTY);
    },
  };
});

/** Whether the raccoon is wearing exactly this outfit, for a card that says so. */
export function isOn(outfit: Outfit, inventory = useThings.getState().inventory): boolean {
  const on = wornOutfit(inventory);
  /* Shoes are the day's choice, not the look: slippers on do not make a
     barefoot outfit some other outfit. */
  const bare = new Set<WearSlot>(OUTFIT_BARE_SLOTS);
  const slots = new Set<WearSlot>(
    [...WEAR_SLOTS].filter((slot) => !bare.has(slot) && (on[slot] ?? outfit[slot])),
  );
  for (const slot of slots) if (on[slot] !== outfit[slot]) return false;
  return true;
}

/** The slots an outfit names, for a card's row of marks. */
export function slotsOf(outfit: Outfit): readonly { slot: WearSlot; itemId: string }[] {
  const out: { slot: WearSlot; itemId: string }[] = [];
  for (const slot of WEAR_SLOTS) {
    const itemId = outfit[slot];
    if (itemId !== undefined && slotFor(itemId) === slot) out.push({ slot, itemId });
  }
  return out;
}

export { STORAGE_KEY as OUTFITS_KEY };
