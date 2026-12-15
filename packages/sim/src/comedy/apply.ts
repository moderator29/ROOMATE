/**
 * The ripple, through the real game (`docs/design/COMEDY.md` §3.1).
 *
 * Needs through `applyNeedDeltas`, bonds through `adjustRelationship`,
 * grudges and good moments onto the real lists, the landlord's patience
 * clamped as `eviction.ts` clamps it. Money only through `buyItem` and food
 * only through `cook`: a purchase the purse refuses moves nothing and earns
 * no receipt, and a breakfast the larder cannot make is not made.
 */

import { EVICTION, recipe, type RippleChip } from '@roomate/content';
import { applyNeedDeltas, type Needs } from '../needs/needs.js';
import { addFondness, addGrievance, adjustRelationship } from '../ai/memory.js';
import type { Fondness, Grievance, Relationship } from '../ai/types.js';
import type { LandlordState } from '../journey/eviction.js';
import { buyItem, type Holdings } from '../items/purchase.js';
import type { WalletClock } from '../economy/wallet.js';
import { cook } from '../larder/cooking.js';
import type { Larder } from '../larder/larder.js';
import type { ResolvedRipple } from './scene.js';

/** The parts of the flat a bit can move, keyed by actor id. */
export interface FlatLife {
  readonly needs: Readonly<Record<string, Needs>>;
  readonly relationships: Readonly<Record<string, readonly Relationship[]>>;
  readonly grievances: Readonly<Record<string, readonly Grievance[]>>;
  readonly fondness: Readonly<Record<string, readonly Fondness[]>>;
  readonly cleanliness: number;
  readonly landlord: LandlordState;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Everything a ripple does that is not money or food. */
export function applyComedyRipple(
  life: FlatLife,
  ripple: ResolvedRipple,
  day: number,
  runId: string,
): FlatLife {
  const needs: Record<string, Needs> = { ...life.needs };
  for (const change of ripple.needs) {
    const current = needs[change.who];
    if (current !== undefined) needs[change.who] = applyNeedDeltas(current, change.deltas);
  }
  const relationships: Record<string, readonly Relationship[]> = { ...life.relationships };
  for (const bond of ripple.bonds) {
    relationships[bond.who] = adjustRelationship(relationships[bond.who] ?? [], bond.toward, {
      warmth: bond.warmth,
      trust: bond.trust,
    });
  }
  const grievances: Record<string, readonly Grievance[]> = { ...life.grievances };
  for (const grudge of ripple.grudges) {
    grievances[grudge.who] = addGrievance(grievances[grudge.who] ?? [], {
      aboutId: grudge.about,
      kind: 'pulled-a-fast-one',
      objectId: runId,
      day,
    });
  }
  const fondness: Record<string, readonly Fondness[]> = { ...life.fondness };
  for (const fond of ripple.fondness) {
    fondness[fond.who] = addFondness(fondness[fond.who] ?? [], {
      aboutId: fond.about,
      kind: 'made-me-laugh',
      objectId: runId,
      day,
    });
  }
  return {
    needs,
    relationships,
    grievances,
    fondness,
    cleanliness: clamp(life.cleanliness + ripple.cleanliness, 0, 100),
    landlord: {
      ...life.landlord,
      patience: clamp(
        Math.round(life.landlord.patience + ripple.patience),
        EVICTION.patienceMin,
        EVICTION.patienceMax,
      ),
    },
  };
}

export interface SettledBuys {
  readonly holdings: Readonly<Record<string, Holdings>>;
  /** One receipt chip per purchase the purse accepted. Never for a refusal. */
  readonly receipts: readonly { readonly who: string; readonly chip: RippleChip }[];
}

/** The bit's purchases, through the real purse, at the catalogue's own price. */
export function settleComedyBuys(
  holdings: Readonly<Record<string, Holdings>>,
  ripple: ResolvedRipple,
  at: WalletClock,
): SettledBuys {
  const next: Record<string, Holdings> = { ...holdings };
  const receipts: { who: string; chip: RippleChip }[] = [];
  for (const buy of ripple.buys) {
    const mine = next[buy.who];
    if (mine === undefined) continue;
    const done = buyItem(mine, buy.buyableId, at);
    if (!done.ok) continue;
    next[buy.who] = done.holdings;
    receipts.push({ who: buy.who, chip: { kind: 'receipt', buyableId: buy.buyableId } });
  }
  return { holdings: next, receipts };
}

/** The bit's cooking, from the real larder on the cooker. Short of food, nothing is made. */
export function settleComedyCooking(larder: Larder, ripple: ResolvedRipple, day: number): Larder {
  let next = larder;
  for (const meal of ripple.cooks) {
    const def = recipe(meal.recipeId);
    if (def === undefined) continue;
    const done = cook(next, def, 'cooker', day);
    if (done.ok) next = done.larder;
  }
  return next;
}
