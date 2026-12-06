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

/*
 * Only what a caller actually reads. There used to be three more fields —
 * the inventory after the use, the deltas applied and a "that was the last
 * one" flag — and nothing outside this file's own test ever read any of
 * them: the flat takes `needs` and `line`, and the pocket sheet does the
 * decrement itself. Dead fields that tests keep warm are worse than no
 * fields, because the next reader trusts them.
 */
export interface ItemUseEffects {
  readonly itemId: string;
  /** What he feels afterwards. */
  readonly needs: Needs;
  /** What he says about it. */
  readonly line: string;
}

export type ItemUseResult =
  | { readonly ok: true; readonly effects: ItemUseEffects }
  | { readonly ok: false; readonly reason: string };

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
      line: use.line,
    },
  };
}
