/**
 * Keeping the cat: the shopping, and the five things a raccoon can do about it.
 *
 * One entry point, `careForCat`, the way the life chapters have `actOnSpell`.
 * A price is resolved from the definition in `packages/content/src/pet` and
 * never passed in: the caller says what it did and is told what it cost.
 *
 * The vet bill goes through `splitBill`, the same rule the illness chapter's
 * carried-in bill keeps — the purse pays what it holds, the flat finds the
 * rest, and the difference is shown rather than quietly forgiven. So the vet
 * never refuses a cat that needs it for want of money, which matters: the
 * one door that must always be open is the one that gets the animal seen.
 */

import { CAT, catAction, type CatActionId, type CharacterId, type NeedKey } from '@roomate/content';
import { splitBill, type BillSplit } from '../life/bill.js';
import { clearCatJob, type CatLedger, addCatJob } from './jobs.js';
import type { CatState } from './cat.js';

/* ------------------------------------------------------------- supplies */

export interface CatSupplies {
  /** Feeds left in the bag. */
  readonly foodPortions: number;
  /** Tray fills left in the bag of litter. */
  readonly litterFills: number;
}

/** It turned up with one bag of each. Both figures are read off the tuning. */
export function createCatSupplies(): CatSupplies {
  return { foodPortions: CAT.price.portionsPerBag, litterFills: CAT.tray.fillsPerBag };
}

export type CatShopItem = 'food' | 'litter';

export interface CatPurchase {
  readonly supplies: CatSupplies;
  /** Negative, in minor units. */
  readonly moneyDelta: number;
}

export type CatRefusalId = 'no-food' | 'no-litter' | 'no-job' | 'no-coins' | 'not-poorly';

export type CatResult<T> =
  { readonly ok: true; readonly value: T } | { readonly ok: false; readonly reason: CatRefusalId };

/** What a bag costs and what is in it. Both come off the tuning table. */
export function catShopPrice(item: CatShopItem): number {
  return item === 'food' ? CAT.price.foodBag : CAT.price.litterBag;
}

/**
 * Buy a bag.
 *
 * Refuses when the purse will not cover it, rather than taking the jar
 * negative: a flat that cannot afford litter has a problem the screen should
 * say out loud.
 */
export function buyCatSupplies(
  supplies: CatSupplies,
  item: CatShopItem,
  purseMinor: number,
): CatResult<CatPurchase> {
  const costMinor = catShopPrice(item);
  if (purseMinor < costMinor) return { ok: false, reason: 'no-coins' };
  const next: CatSupplies =
    item === 'food'
      ? { ...supplies, foodPortions: supplies.foodPortions + CAT.price.portionsPerBag }
      : { ...supplies, litterFills: supplies.litterFills + CAT.tray.fillsPerBag };
  return { ok: true, value: { supplies: next, moneyDelta: -costMinor } };
}

/* ----------------------------------------------------------------- care */

export interface CatCareInput {
  readonly cat: CatState;
  readonly ledger: CatLedger;
  readonly supplies: CatSupplies;
  /** The purse the bill comes out of, in minor units. */
  readonly purseMinor: number;
  /** Who is doing it. The jobs ledger credits them by name. */
  readonly who: CharacterId;
  /** Today, so a job this creates is dated. */
  readonly day: number;
}

export interface CatCare {
  readonly cat: CatState;
  readonly ledger: CatLedger;
  readonly supplies: CatSupplies;
  /** Applied to whoever did it, not to the flat. */
  readonly needDeltas: Readonly<Partial<Record<NeedKey, number>>>;
  /** Points of flat cleanliness it puts back. */
  readonly cleanlinessDelta: number;
  /** Negative, in minor units: what came out of the purse. */
  readonly moneyDelta: number;
  /** Set only when a bill was bigger than the purse. */
  readonly bill: BillSplit | null;
  readonly minutes: number;
  /** The line the player reads, written in content. */
  readonly outcome: string;
}

function clampMeter(value: number): number {
  return Math.min(CAT.max, Math.max(CAT.min, value));
}

/**
 * Do one thing about the cat.
 *
 * Every refusal names something the player can fix, and nothing here
 * half-succeeds: either the whole action lands or the state is untouched.
 */
export function careForCat(action: CatActionId, input: CatCareInput): CatResult<CatCare> {
  const def = catAction(action);
  const { cat, supplies, who, day } = input;

  if (def.foodPortions !== undefined && supplies.foodPortions < def.foodPortions) {
    return { ok: false, reason: 'no-food' };
  }
  if (def.litterFills !== undefined && supplies.litterFills < def.litterFills) {
    return { ok: false, reason: 'no-litter' };
  }
  if (def.mends === true && !cat.poorly) {
    return { ok: false, reason: 'not-poorly' };
  }

  let ledger = input.ledger;
  let cleanlinessDelta = 0;
  if (def.clears !== undefined) {
    const cleared = clearCatJob(ledger, def.clears, who);
    if (!cleared.ok) return { ok: false, reason: 'no-job' };
    ledger = cleared.value.ledger;
    cleanlinessDelta += cleared.value.cleanlinessRestore;
  }
  if (def.job !== undefined) {
    ledger = addCatJob(ledger, def.job, day);
  }

  const costMinor = def.costMinor ?? 0;
  const bill = costMinor > 0 ? splitBill(costMinor, input.purseMinor) : null;

  const emptiedTray = def.clears === 'tray';
  const next: CatState = {
    ...cat,
    fed: clampMeter(cat.fed + (def.fedDelta ?? 0)),
    content: clampMeter(cat.content + (def.contentDelta ?? 0)),
    trayUses: emptiedTray ? 0 : cat.trayUses,
    sinceTrayMinutes: emptiedTray ? 0 : cat.sinceTrayMinutes,
    starvedHours: def.mends === true ? 0 : cat.starvedHours,
    poorly: def.mends === true ? false : cat.poorly,
  };

  return {
    ok: true,
    value: {
      cat: next,
      ledger,
      supplies: {
        foodPortions: supplies.foodPortions - (def.foodPortions ?? 0),
        litterFills: supplies.litterFills - (def.litterFills ?? 0),
      },
      needDeltas: def.needDeltas ?? {},
      cleanlinessDelta,
      moneyDelta: bill === null ? 0 : -bill.paidMinor,
      bill,
      minutes: def.minutes,
      outcome: def.outcome,
    },
  };
}
