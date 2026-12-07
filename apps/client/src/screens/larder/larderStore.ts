/**
 * The kitchen, as the app holds it.
 *
 * It owns no rules. Every movement is a call into `packages/sim/src/larder`:
 * putting shopping away, going off, cooking, eating. What this adds is the
 * three things a store has to do — remember across a reload, bridge to the
 * bag, and tell the screen what happened.
 *
 * **Why the kitchen keeps its own lines.** Food that has been put away is
 * held in the same `OwnedItem` model as everything else the player owns, but
 * in its own container: `apps/client/src/state/things.ts` belongs to another
 * lane this week and exposes no way to take a `stored` line back out again,
 * which cooking has to do. So shopping leaves the bag through the bag's own
 * `useUp` and arrives here, with what was paid for it carried across so a
 * spoiled thing is an honest loss. The seam to close — one `consume(lineId,
 * count)` on the bag — is written up in the report and in `docs/TODO.md`.
 */

import { create } from 'zustand';
import { z } from 'zod';
import {
  catalogueItem,
  formatCoins,
  larderPlace,
  larderText,
  mealDef,
  MEAL_GRADE,
  recipe,
  SPOILAGE,
  type ApplianceId,
  type LarderPlaceId,
} from '@roomate/content';
import {
  clearSpoiled,
  cook,
  eat,
  lineById,
  lineLife,
  takeOut,
  LARDER_REFUSAL,
  moveToPlace,
  putAway,
  type CookDone,
  type Larder,
  type OwnedItem,
  type SpoilClearance,
} from '@roomate/sim';
import { useThings } from '../../state/things.ts';
import { useGameStore } from '../../game/store.ts';
import { reportSaveIssue } from '../../state/saveHealth.ts';

const STORAGE_KEY = 'roomate.larder.v1';

const PLACES = ['shelf', 'chiller'] as const satisfies readonly LarderPlaceId[];

const lineSchema: z.ZodType<OwnedItem> = z.object({
  id: z.number().int().positive(),
  itemId: z.string().min(1),
  count: z.number().int().positive(),
  place: z.literal('stored'),
  acquiredDay: z.number().int().nonnegative(),
  paidMinor: z.number().int().nonnegative(),
  stacks: z.boolean(),
});

const persistedSchema = z.object({
  items: z.array(lineSchema).catch([]),
  nextId: z.number().int().positive().catch(1),
  places: z.record(z.string(), z.enum(PLACES)).catch({}),
});

export type PersistedLarder = z.infer<typeof persistedSchema>;

const DEFAULTS: PersistedLarder = { items: [], nextId: 1, places: {} };

/**
 * Read one stored kitchen.
 *
 * A line with no cupboard, or a cupboard with no line, is a save that would
 * draw a shelf of invisible food. Both are dropped. Exported so the save
 * rules are testable without a browser.
 */
export function parseLarder(stored: unknown): PersistedLarder {
  const result = persistedSchema.safeParse(stored);
  if (!result.success) return DEFAULTS;
  const ids = new Set(result.data.items.map((line) => line.id));
  const items =
    ids.size === result.data.items.length
      ? result.data.items.filter((line) => result.data.places[String(line.id)] !== undefined)
      : [];
  const kept = new Set(items.map((line) => line.id));
  const places: Record<string, LarderPlaceId> = {};
  for (const [key, place] of Object.entries(result.data.places)) {
    if (kept.has(Number(key))) places[key] = place;
  }
  const highest = items.reduce((top, line) => Math.max(top, line.id), 0);
  return { items, nextId: Math.max(result.data.nextId, highest + 1), places };
}

/** The value the sim's rules take, from what is stored. */
export function larderFrom(stored: PersistedLarder): Larder {
  const places: Record<number, LarderPlaceId> = {};
  for (const [key, place] of Object.entries(stored.places)) places[Number(key)] = place;
  return { inventory: { items: stored.items, nextId: stored.nextId }, places };
}

function storedFrom(larder: Larder): PersistedLarder {
  const places: Record<string, LarderPlaceId> = {};
  for (const [key, place] of Object.entries(larder.places)) places[key] = place;
  return { items: [...larder.inventory.items], nextId: larder.inventory.nextId, places };
}

function read(): PersistedLarder {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) return DEFAULTS;
    const parsed: unknown = JSON.parse(raw);
    return parseLarder(parsed);
  } catch {
    reportSaveIssue('unreadable');
    return DEFAULTS;
  }
}

function write(stored: PersistedLarder): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
  } catch {
    reportSaveIssue('blocked');
  }
}

/** What a kitchen action gave back, or why it did not happen. */
export type KitchenResult =
  | { readonly ok: true; readonly line: string }
  | { readonly ok: false; readonly reason: string };

export interface CookOutcome {
  readonly ok: true;
  readonly line: string;
  readonly done: CookDone;
}

export type CookOutcomeResult = CookOutcome | { readonly ok: false; readonly reason: string };

export interface LarderStore {
  readonly larder: Larder;
  /** Take a carried line out of the bag and put it in a cupboard. */
  readonly putAwayLine: (lineId: number, place: LarderPlaceId, day: number) => KitchenResult;
  /** Everything edible in the bag, in one go. */
  readonly putAwayAll: (day: number) => KitchenResult;
  readonly moveLine: (lineId: number, place: LarderPlaceId) => KitchenResult;
  readonly eatLine: (lineId: number, day: number) => KitchenResult;
  readonly cookRecipe: (recipeId: string, at: ApplianceId, day: number) => CookOutcomeResult;
  readonly binSpoiled: (day: number) => SpoilClearance;
  /** Throw out one line that has turned, and nothing else. */
  readonly binLine: (lineId: number, day: number) => KitchenResult;
  readonly reset: () => void;
}

/** The name a player reads for anything the kitchen holds. */
export function kitchenName(itemId: string): string {
  return mealDef(itemId)?.name ?? catalogueItem(itemId)?.name ?? itemId;
}

export const useLarder = create<LarderStore>((set, get) => {
  const stored = read();

  const land = (larder: Larder): void => {
    const next = storedFrom(larder);
    set({ larder });
    write(next);
  };

  /** Which cupboard a thing should go in when nobody has said. */
  const suggestPlace = (itemId: string): LarderPlaceId => {
    const entry = catalogueItem(itemId);
    return entry?.category === 'produce' || entry?.category === 'readymade' ? 'chiller' : 'shelf';
  };

  const putOne = (lineId: number, place: LarderPlaceId, day: number): KitchenResult => {
    const things = useThings.getState();
    const line = things.inventory.items.find((entry) => entry.id === lineId);
    if (line === undefined || line.place !== 'carried') {
      return { ok: false, reason: LARDER_REFUSAL.notFound };
    }
    const done = putAway(
      get().larder,
      {
        itemId: line.itemId,
        count: line.count,
        place,
        // The price goes with the things, so what spoils is an honest loss.
        paidMinor: line.paidMinor,
      },
      day,
    );
    if (!done.ok) return { ok: false, reason: done.reason };
    // Out of the bag, one at a time: `useUp` is the bag's own way out.
    for (let taken = 0; taken < line.count; taken += 1) {
      const gone = useThings.getState().useUp(line.itemId);
      if (!gone.ok) return { ok: false, reason: gone.reason };
    }
    land(done.larder);
    return { ok: true, line: larderText('larder.putaway.done', { name: kitchenName(line.itemId) }) };
  };

  return {
    larder: larderFrom(stored),

    putAwayLine: (lineId, place, day) => putOne(lineId, place, day),

    putAwayAll: (day) => {
      const bag = carriedFood(useThings.getState().inventory.items);
      if (bag.length === 0) return { ok: false, reason: LARDER_REFUSAL.notFound };
      let last: KitchenResult = { ok: false, reason: LARDER_REFUSAL.notFound };
      let put = 0;
      for (const line of bag) {
        last = putOne(line.id, suggestPlace(line.itemId), day);
        // A full cupboard stops that line, not the shopping: the rest still
        // goes away and the refusal is what the player is told about.
        if (last.ok) put += line.count;
      }
      if (put === 0) return last;
      return { ok: true, line: larderText('larder.putaway.all', { count: put }) };
    },

    moveLine: (lineId, place) => {
      const done = moveToPlace(get().larder, lineId, place);
      if (!done.ok) return { ok: false, reason: done.reason };
      land(done.larder);
      return {
        ok: true,
        line: larderText('larder.moved', {
          name: kitchenName(done.line.itemId),
          place: larderPlace(place).name.toLowerCase(),
        }),
      };
    },

    eatLine: (lineId, day) => {
      const game = useGameStore.getState();
      const done = eat(get().larder, game.needs, lineId, day);
      if (!done.ok) return { ok: false, reason: done.reason };
      land(done.larder);
      /*
       * The meter the HUD reads is the one that moves. While the flat's own
       * loop is ticking it owns `needs` and will write over this on its next
       * frame — `game/localGame.ts` is the gameplay lane's file and the eat
       * intent it needs is named in the report.
       */
      game.patch({ needs: done.needs });
      return {
        ok: true,
        line: larderText('larder.eat.done', {
          name: kitchenName(done.itemId),
          hunger: done.hunger,
        }),
      };
    },

    cookRecipe: (recipeId, at, day) => {
      const def = recipe(recipeId);
      if (def === undefined) return { ok: false, reason: LARDER_REFUSAL.notFound };
      const done = cook(get().larder, def, at, day);
      if (!done.ok) return { ok: false, reason: done.reason };
      land(done.larder);
      return {
        ok: true,
        done,
        line: larderText(done.portions === 1 ? 'larder.cook.doneone' : 'larder.cook.done', {
          name: def.name,
          grade: MEAL_GRADE[done.grade].label.toLowerCase(),
          count: done.portions,
        }),
      };
    },

    binLine: (lineId, day) => {
      const here = get().larder;
      const line = lineById(here, lineId);
      if (line === undefined) return { ok: false, reason: LARDER_REFUSAL.notFound };
      const life = lineLife(here, line, day);
      // Only something that has actually turned goes in the bin from here.
      // Throwing away good food is a different decision and it has no button.
      if (life === undefined || life.state !== 'spoiled') {
        return { ok: false, reason: LARDER_REFUSAL.notFound };
      }
      const gone = takeOut(here, lineId, line.count);
      if (!gone.ok) return { ok: false, reason: gone.reason };
      land(gone.larder);
      const game = useGameStore.getState();
      game.patch({
        needs: {
          ...game.needs,
          sanity: Math.max(0, game.needs.sanity - SPOILAGE.sanityPerSpoiled * line.count),
        },
      });
      return {
        ok: true,
        line: larderText('larder.spoiled.cleared', { amount: formatCoins(line.paidMinor) }),
      };
    },

    binSpoiled: (day) => {
      const gone = clearSpoiled(get().larder, day);
      if (gone.lost.length > 0) {
        land(gone.larder);
        const game = useGameStore.getState();
        game.patch({
          needs: { ...game.needs, sanity: Math.max(0, game.needs.sanity - gone.sanityCost) },
        });
      }
      return gone;
    },

    reset: () => {
      set({ larder: larderFrom(DEFAULTS) });
      write(DEFAULTS);
    },
  };
});

/** Everything in the bag the kitchen would take, oldest line first. */
export function carriedFood(lines: readonly OwnedItem[]): readonly OwnedItem[] {
  return lines
    .filter((line) => line.place === 'carried' && isEdible(line.itemId))
    .sort((a, b) => a.id - b.id);
}

function isEdible(itemId: string): boolean {
  const entry = catalogueItem(itemId);
  if (entry === undefined) return false;
  return (
    entry.category === 'produce' ||
    entry.category === 'pantry' ||
    entry.category === 'readymade' ||
    entry.category === 'drink'
  );
}

/** The bag's edible lines, live, for the screen. */
export function useCarriedFood(): readonly OwnedItem[] {
  return carriedFood(useThings((s) => s.items));
}
