/**
 * Wearing an outfit you saved a week ago.
 *
 * The directive asks for saved outfits, and the equipment model already
 * holds the hard half: a thing you own is a line, a line knows its slot,
 * and the raccoon wears the lines marked `worn`. An outfit is therefore not
 * a new kind of possession — it is a *note of which things were on*, and
 * putting it back on is a set of moves between places.
 *
 * Which makes the only real rule here an honest one. A note written last
 * week can name a cap you have since sold, and the founder's standing rule
 * is that a screen never pretends: wearing that outfit must put on
 * everything you still have, leave the rest bare, and say plainly what is
 * gone. So this plans the moves and names the gaps, and the store carries
 * them out. Nothing is guessed and nothing is substituted — a missing hat
 * does not become another hat.
 *
 * Pure, as everything in `sim` is: no clock, no random, no store.
 */

import { WEAR_SLOTS, slotFor, type Outfit, type WearSlot } from '@roomate/content';
import type { Inventory } from '../items/owned.js';

/** One thing the outfit asks for that the player does not own any more. */
export interface MissingWear {
  readonly slot: WearSlot;
  readonly itemId: string;
}

/**
 * What it would take to be wearing this outfit.
 *
 * Every field is a slot's worth of work, so a plan with four empty lists
 * means the raccoon is already dressed and nothing should move. The store
 * checks exactly that before it writes a save or plays a sound.
 */
export interface OutfitPlan {
  /** Line ids to move onto the raccoon, in the order slots are listed. */
  readonly putOn: readonly number[];
  /** Slots the outfit leaves bare, which something is currently in. */
  readonly takeOff: readonly WearSlot[];
  /** Named by the outfit, no longer owned. The screen says so; nothing is swapped in. */
  readonly missing: readonly MissingWear[];
  /** Right already. Not work, but the screen counts them to say how much of it fits. */
  readonly keep: readonly WearSlot[];
}

/** Whether a plan would move anything at all. */
export function changesAnything(plan: OutfitPlan): boolean {
  return plan.putOn.length > 0 || plan.takeOff.length > 0;
}

/**
 * The outfit a list of worn item ids describes: what another player has on,
 * as the room state carries it.
 *
 * The list is the server's, but it is read as carefully as anything off a
 * wire: an id nothing in the catalogue wears is dropped, and a slot is only
 * ever filled once (the first id wins), so a raccoon cannot be drawn in two
 * hats whatever arrives.
 */
export function outfitOfWorn(itemIds: Iterable<string>): Outfit {
  const outfit: Partial<Record<WearSlot, string>> = {};
  for (const itemId of itemIds) {
    const slot = slotFor(itemId);
    if (slot !== undefined && outfit[slot] === undefined) outfit[slot] = itemId;
  }
  return outfit;
}

/** What the raccoon has on, as an outfit worth saving. */
export function wornOutfit(inventory: Inventory): Outfit {
  const outfit: Partial<Record<WearSlot, string>> = {};
  for (const line of inventory.items) {
    if (line.place !== 'worn') continue;
    const slot = slotFor(line.itemId);
    if (slot !== undefined) outfit[slot] = line.itemId;
  }
  return outfit;
}

/**
 * The line to wear for a wanted item: the oldest one owned, wherever it is.
 *
 * Oldest first so putting an outfit on twice picks the same line twice, and
 * two identical caps never swap places between wearings for no reason. A
 * line already on the raccoon is a candidate too — that is the no-op case,
 * and the caller spots it by comparing with what is worn.
 */
function lineToWear(inventory: Inventory, itemId: string): number | undefined {
  let best: number | undefined;
  for (const line of inventory.items) {
    if (line.itemId !== itemId) continue;
    if (best === undefined || line.id < best) best = line.id;
  }
  return best;
}

/** What is on in one slot now, as a line. */
function wearingIn(
  inventory: Inventory,
  slot: WearSlot,
): { id: number; itemId: string } | undefined {
  for (const line of inventory.items) {
    if (line.place !== 'worn') continue;
    if (slotFor(line.itemId) !== slot) continue;
    return { id: line.id, itemId: line.itemId };
  }
  return undefined;
}

/**
 * Work out the moves that put this outfit on.
 *
 * Slot by slot, in the order the wardrobe lists them, so the plan reads the
 * same way the screen does and a test can name an order.
 *
 * An item filed under a slot it cannot go in is counted missing rather than
 * forced: that is a corrupt save, not a sale, but the player's position is
 * the same — the slot stays bare — and a hat is never put on a foot to hide
 * the fault.
 */
export function planOutfit(inventory: Inventory, outfit: Outfit): OutfitPlan {
  const putOn: number[] = [];
  const takeOff: WearSlot[] = [];
  const missing: MissingWear[] = [];
  const keep: WearSlot[] = [];

  for (const slot of WEAR_SLOTS) {
    const want = outfit[slot];
    const have = wearingIn(inventory, slot);

    if (want === undefined) {
      if (have !== undefined) takeOff.push(slot);
      continue;
    }

    if (slotFor(want) !== slot) {
      missing.push({ slot, itemId: want });
      if (have !== undefined) takeOff.push(slot);
      continue;
    }

    if (have?.itemId === want) {
      keep.push(slot);
      continue;
    }

    const line = lineToWear(inventory, want);
    if (line === undefined) {
      missing.push({ slot, itemId: want });
      if (have !== undefined) takeOff.push(slot);
      continue;
    }
    putOn.push(line);
  }

  return { putOn, takeOff, missing, keep };
}

/**
 * How much of a saved outfit the player can still wear, as a count of slots.
 *
 * The screen prints this on a card so a note written before a clear-out
 * reads honestly before it is tapped, not after.
 */
export function outfitFit(
  inventory: Inventory,
  outfit: Outfit,
): { readonly wearable: number; readonly named: number } {
  const plan = planOutfit(inventory, outfit);
  const named = WEAR_SLOTS.filter((slot) => outfit[slot] !== undefined).length;
  return { wearable: named - plan.missing.length, named };
}
