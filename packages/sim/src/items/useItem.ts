/**
 * Using something you bought.
 *
 * The shop could take your coins and give you a number in a list; this is
 * the rule that makes owning a thing matter. It is deliberately small and
 * deliberately pure: given what you hold and how you feel, it says what
 * using one does, or why it would do nothing.
 *
 * Tuning lives in `packages/content` (`SHOP_ITEMS[].use`), never here. This
 * file only decides whether the use is allowed and what the result is.
 */

import { ITEM_USE_REFUSAL, NEED_KEYS, NEEDS, getShopItem, type NeedKey } from '@roomate/content';
import { applyNeedDeltas, type Needs } from '../needs/needs.js';

/** How many of each item the raccoon is carrying, by item id. */
export type Owned = Readonly<Record<string, number>>;

export interface ItemUseEffects {
  readonly itemId: string;
  /** What he feels afterwards. */
  readonly needs: Needs;
  /** What he is carrying afterwards: the one used is gone. */
  readonly owned: Owned;
  /** The deltas that were actually applied, for the HUD to flash. */
  readonly needDeltas: Partial<Record<NeedKey, number>>;
  /** What he says about it. */
  readonly line: string;
  /** True when that was the last one. The screen closes on it. */
  readonly wasLast: boolean;
}

export type ItemUseResult =
  | { readonly ok: true; readonly effects: ItemUseEffects }
  | { readonly ok: false; readonly reason: string };

/** One fewer of `itemId`, with the entry removed when it runs out. */
function spend(owned: Owned, itemId: string): Owned {
  const held = owned[itemId] ?? 0;
  const next: Record<string, number> = { ...owned };
  if (held <= 1) delete next[itemId];
  else next[itemId] = held - 1;
  return next;
}

/**
 * Whether anything this item gives has room to land.
 *
 * A raccoon with full hunger gains nothing from noodles, and spending the
 * last pot for no change is the sort of thing a player never forgives. A
 * cost on its own (the noodles' small sanity hit) does not count as room.
 */
function wouldChangeAnything(needs: Needs, deltas: Partial<Record<NeedKey, number>>): boolean {
  for (const key of NEED_KEYS) {
    const delta = deltas[key];
    if (delta === undefined || delta <= 0) continue;
    if (needs[key] < NEEDS.max) return true;
  }
  return false;
}

/**
 * Use one of `itemId`, if there is one and it would do something.
 *
 * Refuses when nothing is held, when the item is a keepsake rather than a
 * consumable, and when every need it would fill is already full.
 */
export function useItem(needs: Needs, owned: Owned, itemId: string): ItemUseResult {
  const held = owned[itemId] ?? 0;
  if (held <= 0) return { ok: false, reason: ITEM_USE_REFUSAL.none };

  const item = getShopItem(itemId);
  const use = item?.use;
  if (item === undefined || use === undefined) {
    return { ok: false, reason: ITEM_USE_REFUSAL.noEffect };
  }

  if (!wouldChangeAnything(needs, use.needDeltas)) {
    return { ok: false, reason: ITEM_USE_REFUSAL.full };
  }

  return {
    ok: true,
    effects: {
      itemId,
      needs: applyNeedDeltas(needs, use.needDeltas),
      owned: spend(owned, itemId),
      needDeltas: use.needDeltas,
      line: use.line,
      wasLast: held === 1,
    },
  };
}

/** Everything held that could be used right now, in shop order. */
export function usableItems(owned: Owned): readonly string[] {
  return Object.keys(owned)
    .filter((id) => (owned[id] ?? 0) > 0 && getShopItem(id)?.use !== undefined)
    .sort();
}
