/**
 * The kitchen, as the app holds it.
 *
 * It owns no rules and, since Lane G added `consume`, it owns no lines
 * either. Every grocery in the Shelf and the Chiller is a line in
 * `apps/client/src/state/things.ts` with `place: 'stored'` — the same line
 * the bag bought, with the same id, the same day and the same price — and
 * the only thing this store keeps about it is the one fact the four
 * `ItemPlace` values cannot carry: which cupboard it is in.
 *
 * Every movement is a call into `packages/sim/src/larder` for the decision
 * and into `useThings` for the effect:
 *
 * - putting shopping away is `things.putAway`, so the line keeps its
 *   identity rather than being destroyed in the bag and recreated here;
 * - cooking and eating are `things.consume`, which pro-rates what was paid
 *   with the things taken and drops the line at nought;
 * - what has turned is binned the same way, and the loss is named.
 *
 * **The one thing still held here: a pot that has just been cooked.** The
 * bag can buy a line, sell one, move one and spend one, but it cannot yet
 * mint one for something that was *made* rather than bought, and a meal is
 * not for sale at any price. So a cooked pot waits here, under a negative
 * line id so it can never be mistaken for one of the bag's, until the bag
 * grows a `receive(itemId, count, { place, paidMinor })`. Everything else
 * about a meal — where it sits, how long it keeps, who eats it — is the
 * same code path as a tomato.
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
  contentsOf,
  lineLife,
  useFirst,
  cook,
  eat,
  isKitchenItem,
  itemsIn,
  LARDER_REFUSAL,
  lineById,
  freeSlots,
  type CookDone,
  type Inventory,
  type Larder,
  type FoodLife,
  type OwnedItem,
  type SpoilClearance,
} from '@roomate/sim';
import { useJarClock } from '../../state/jar.ts';
import { useThings } from '../../state/things.ts';
import { useGameStore } from '../../game/store.ts';
import { reportSaveIssue } from '../../state/saveHealth.ts';

/*
 * v2 is a different kind of save, not a bigger one: v1 held the kitchen's
 * own lines, and those lines now belong to the bag. A v1 file is left where
 * it is rather than read, and nothing shipped has ever written one.
 */
const STORAGE_KEY = 'roomate.larder.v2';

const PLACES = ['shelf', 'chiller'] as const satisfies readonly LarderPlaceId[];

/** A pot waiting for the bag to be able to hold it. Negative id, always. */
const mealLineSchema: z.ZodType<OwnedItem> = z.object({
  id: z.number().int().negative(),
  itemId: z.string().min(1),
  count: z.number().int().positive(),
  place: z.literal('stored'),
  acquiredDay: z.number().int().nonnegative(),
  paidMinor: z.number().int().nonnegative(),
  stacks: z.boolean(),
});

const persistedSchema = z.object({
  places: z.record(z.string(), z.enum(PLACES)).catch({}),
  meals: z.array(mealLineSchema).catch([]),
  nextMealId: z.number().int().negative().catch(-1),
});

export type PersistedLarder = z.infer<typeof persistedSchema>;

const DEFAULTS: PersistedLarder = { places: {}, meals: [], nextMealId: -1 };

/**
 * Read one stored kitchen.
 *
 * A meal id that two pots share is a save that would write over itself, so
 * it is dropped whole rather than half trusted. Exported so the save rules
 * are testable without a browser.
 */
export function parseLarder(stored: unknown): PersistedLarder {
  const result = persistedSchema.safeParse(stored);
  if (!result.success) return DEFAULTS;
  const ids = new Set(result.data.meals.map((line) => line.id));
  const meals = ids.size === result.data.meals.length ? result.data.meals : [];
  const lowest = meals.reduce((bottom, line) => Math.min(bottom, line.id), 0);
  return {
    places: result.data.places,
    meals,
    nextMealId: Math.min(result.data.nextMealId, lowest - 1),
  };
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

/** Which cupboard a thing goes in when nobody has said. */
function suggestPlace(itemId: string): LarderPlaceId {
  const entry = catalogueItem(itemId);
  if (entry === undefined) return 'chiller';
  return entry.category === 'produce' || entry.category === 'readymade' ? 'chiller' : 'shelf';
}

/**
 * The kitchen, built from what is owned.
 *
 * Food that is put away is food in the kitchen, however it got there: a line
 * the bag's own screen stored, with no cupboard written down for it, is
 * adopted into the one its shelf suggests rather than left invisible. That
 * is what makes the two screens one cupboard instead of two.
 */
export function larderOf(inventory: Inventory, saved: PersistedLarder): Larder {
  const stored = itemsIn(inventory, 'stored').filter((line) => isKitchenItem(line.itemId));
  const places: Record<number, LarderPlaceId> = {};
  for (const line of stored) {
    places[line.id] = saved.places[String(line.id)] ?? suggestPlace(line.itemId);
  }
  for (const line of saved.meals) {
    places[line.id] = saved.places[String(line.id)] ?? 'chiller';
  }
  return {
    inventory: { items: [...stored, ...saved.meals], nextId: inventory.nextId },
    places,
  };
}

/** Whether a line is a pot this store is holding rather than one of the bag's. */
function isHeldHere(lineId: number): boolean {
  return lineId < 0;
}

/** Whether some came off a line, or why none did. */
type Spent = { readonly ok: true } | { readonly ok: false; readonly reason: string };

/** What a kitchen action gave back, or why it did not happen. */
export type KitchenResult =
  { readonly ok: true; readonly line: string } | { readonly ok: false; readonly reason: string };

export interface CookOutcome {
  readonly ok: true;
  readonly line: string;
  readonly done: CookDone;
}

export type CookOutcomeResult = CookOutcome | { readonly ok: false; readonly reason: string };

export interface LarderStore extends PersistedLarder {
  /** The kitchen the rules take, built from the bag plus the pots held here. */
  readonly larder: Larder;
  /** Put a line of shopping into a cupboard. */
  readonly putAwayLine: (lineId: number, place: LarderPlaceId, day: number) => KitchenResult;
  /** Everything edible in the bag, in one go. */
  readonly putAwayAll: (day: number) => KitchenResult;
  readonly moveLine: (lineId: number, place: LarderPlaceId) => KitchenResult;
  readonly eatLine: (lineId: number, day: number) => KitchenResult;
  readonly cookRecipe: (recipeId: string, at: ApplianceId, day: number) => CookOutcomeResult;
  /** Throw out one line that has turned, and nothing else. */
  readonly binLine: (lineId: number, day: number) => KitchenResult;
  readonly binSpoiled: (day: number) => SpoilClearance;
  readonly reset: () => void;
}

/** The name a player reads for anything the kitchen holds. */
export function kitchenName(itemId: string): string {
  return mealDef(itemId)?.name ?? catalogueItem(itemId)?.name ?? itemId;
}

export const useLarder = create<LarderStore>((set, get) => {
  const stored = read();

  /** Save what is held here, and rebuild the kitchen from the bag. */
  const land = (next: PersistedLarder): void => {
    set({ ...next, larder: larderOf(useThings.getState().inventory, next) });
    write(next);
  };

  /** What is held here, without the bag's half. */
  const saved = (): PersistedLarder => {
    const { places, meals, nextMealId } = get();
    return { places, meals, nextMealId };
  };

  /** Take some off a line, whichever side of the seam it is on. */
  const spend = (lineId: number, count: number): Spent => {
    if (!isHeldHere(lineId)) return useThings.getState().consume(lineId, count);
    const here = saved();
    const pot = here.meals.find((line) => line.id === lineId);
    if (pot === undefined || pot.count < count) {
      return { ok: false, reason: LARDER_REFUSAL.notFound };
    }
    const left = pot.count - count;
    land({
      ...here,
      meals:
        left === 0
          ? here.meals.filter((line) => line.id !== lineId)
          : here.meals.map((line) =>
              line.id === lineId
                ? // The price goes with the things, as `release` does it.
                  {
                    ...line,
                    count: left,
                    paidMinor: Math.round((line.paidMinor / line.count) * left),
                  }
                : line,
            ),
    });
    return { ok: true };
  };

  /** Write a cupboard against a line id. */
  const setPlace = (lineId: number, place: LarderPlaceId): void => {
    const here = saved();
    land({ ...here, places: { ...here.places, [String(lineId)]: place } });
  };

  const putOne = (lineId: number, place: LarderPlaceId, _day: number): KitchenResult => {
    const things = useThings.getState();
    const line = things.inventory.items.find((entry) => entry.id === lineId);
    if (line === undefined || line.place !== 'carried') {
      return { ok: false, reason: LARDER_REFUSAL.notFound };
    }
    if (!isKitchenItem(line.itemId)) return { ok: false, reason: LARDER_REFUSAL.notFood };
    if (line.count > freeSlots(get().larder, place)) {
      return { ok: false, reason: LARDER_REFUSAL.full };
    }
    // The bag moves it; the line keeps its id, its day and what was paid.
    const away = things.putAway(lineId);
    if (!away.ok) return { ok: false, reason: away.reason };
    setPlace(lineId, place);
    return {
      ok: true,
      line: larderText('larder.putaway.done', { name: kitchenName(line.itemId) }),
    };
  };

  return {
    ...stored,
    larder: larderOf(useThings.getState().inventory, stored),

    putAwayLine: (lineId, place, day) => putOne(lineId, place, day),

    putAwayAll: (day) => {
      const bag = carriedFood(useThings.getState().items);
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
      const here = get().larder;
      const line = lineById(here, lineId);
      if (line === undefined) return { ok: false, reason: LARDER_REFUSAL.notFound };
      if (here.places[lineId] === place) return { ok: false, reason: LARDER_REFUSAL.samePlace };
      if (line.count > freeSlots(here, place)) return { ok: false, reason: LARDER_REFUSAL.full };
      setPlace(lineId, place);
      return {
        ok: true,
        line: larderText('larder.moved', {
          name: kitchenName(line.itemId),
          place: larderPlace(place).name.toLowerCase(),
        }),
      };
    },

    eatLine: (lineId, day) => {
      const game = useGameStore.getState();
      const done = eat(get().larder, game.needs, lineId, day);
      if (!done.ok) return { ok: false, reason: done.reason };
      const spent = spend(lineId, 1);
      if (!spent.ok) return spent;
      /*
       * The meter the HUD reads is the one that moves. While the flat's own
       * loop is ticking it owns `needs` and will write over this on its next
       * frame; the eat intent that closes that gap belongs to the lane
       * rebuilding the loop, and these rules are the contract it reads.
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

      // The rules decided; the bag does the spending, line by line.
      for (const pick of done.used) {
        const spent = spend(pick.lineId, pick.count);
        if (!spent.ok) return spent;
      }

      const here = saved();
      const id = here.nextMealId;
      const place: LarderPlaceId =
        freeSlots(get().larder, 'chiller') >= done.portions ? 'chiller' : 'shelf';
      land({
        places: { ...here.places, [String(id)]: place },
        meals: [
          ...here.meals,
          {
            id,
            itemId: done.itemId,
            count: done.portions,
            place: 'stored',
            acquiredDay: day,
            paidMinor: done.ingredientsMinor,
            stacks: false,
          },
        ],
        nextMealId: id - 1,
      });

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
      /*
       * Only something that has actually turned goes in the bin from here.
       * Throwing away good food is a different decision and it has no button.
       */
      if (life === undefined) return { ok: false, reason: LARDER_REFUSAL.notFound };
      if (life.state !== 'spoiled') return { ok: false, reason: LARDER_REFUSAL.stillGood };
      const spent = spend(lineId, line.count);
      if (!spent.ok) return spent;
      takeTheMood(SPOILAGE.sanityPerSpoiled * line.count);
      return {
        ok: true,
        line: larderText('larder.spoiled.cleared', { amount: formatCoins(line.paidMinor) }),
      };
    },

    binSpoiled: (day) => {
      const gone: SpoilClearance = clearSpoiled(get().larder, day);
      for (const line of gone.lost) spend(line.id, line.count);
      if (gone.lost.length > 0) takeTheMood(gone.sanityCost);
      return gone;
    },

    reset: () => {
      land(DEFAULTS);
    },
  };
});

/** What finding the chiller like that costs a raccoon. */
function takeTheMood(sanity: number): void {
  const game = useGameStore.getState();
  game.patch({ needs: { ...game.needs, sanity: Math.max(0, game.needs.sanity - sanity) } });
}

/** Everything in the bag the kitchen would take, oldest line first. */
export function carriedFood(lines: readonly OwnedItem[]): readonly OwnedItem[] {
  return lines
    .filter((line) => line.place === 'carried' && isKitchenItem(line.itemId))
    .sort((a, b) => a.id - b.id);
}

/** The bag's edible lines, live, for the screen. */
export function useCarriedFood(): readonly OwnedItem[] {
  return carriedFood(useThings((s) => s.items));
}

/**
 * Keep the kitchen in step with the bag while a screen is open.
 *
 * The bag moves without the kitchen looking — a purchase on the list tab, a
 * line put away from the Bag screen — and the kitchen is derived from it, so
 * it has to be rebuilt when it changes. Subscribed once, as this module is
 * evaluated, which is also where the bag seeds the profile's mirror.
 */
useThings.subscribe((things) => {
  const { places, meals, nextMealId } = useLarder.getState();
  useLarder.setState({ larder: larderOf(things.inventory, { places, meals, nextMealId }) });
});

/** One thing on a shelf: the line itself, what it is called, how it keeps. */
export interface Shelved {
  readonly line: OwnedItem;
  readonly name: string;
  /** Undefined only for a thing with no life of its own, which food has. */
  readonly life: FoodLife | undefined;
}

/**
 * What is really in a cupboard, in the order it ought to be used.
 *
 * This is the list a door should show when it swings open: the lines
 * themselves, with the names and the days a player would read off them, not
 * a menu of words standing in for them. An empty cupboard comes back empty,
 * because it is empty.
 */
export function cupboard(larder: Larder, place: LarderPlaceId, day: number): readonly Shelved[] {
  return useFirst(larder, contentsOf(larder, place), day).map((line) => ({
    line,
    name: kitchenName(line.itemId),
    life: lineLife(larder, line, day),
  }));
}

/** The same shelf, live, for a screen or a prop in the flat. */
export function useCupboard(place: LarderPlaceId): readonly Shelved[] {
  const larder = useLarder((s) => s.larder);
  const { day } = useJarClock();
  return cupboard(larder, place, day);
}
