/**
 * Wearables the catalogue lists that have no model yet, and so are not sold.
 *
 * A thing bought to wear and then not drawn is a refund request, so until an
 * item has a mesh it stays off every shelf (`forSale`). This list is a
 * ratchet: `apps/client/src/scene/wornModels.test.ts` fails if anything
 * sold to wear has no mesh and is not listed here, and fails again if an
 * item listed here has since been modelled, so the list can only shrink.
 * Written 15 December from what the test found: 36 items, all in the body,
 * legs, feet, neck and hands slots.
 *
 * Modelled in the order players see most: body, then feet (shoes are an
 * opt-in; barefoot is the default), then legs, neck and hands, then the
 * folding umbrella.
 */

import type { WearSlot } from './wearables.js';

export interface MissingWearable {
  readonly id: string;
  readonly slot: WearSlot;
}

export const MISSING_WEARABLES: readonly MissingWearable[] = [
  { id: 'print-shirt', slot: 'body' },
  { id: 'evening-dress', slot: 'body' },
  { id: 'day-dress', slot: 'body' },
  { id: 'wrap-dress', slot: 'body' },
  { id: 'pleated-skirt', slot: 'legs' },
  { id: 'party-shirt', slot: 'body' },
  { id: 'fur-slippers', slot: 'feet' },
  { id: 'flip-flops', slot: 'feet' },
  { id: 'rubber-sandals', slot: 'feet' },
  { id: 'canvas-shoes', slot: 'feet' },
  { id: 'running-trainers', slot: 'feet' },
  { id: 'court-trainers', slot: 'feet' },
  { id: 'chunky-trainers', slot: 'feet' },
  { id: 'leather-loafers', slot: 'feet' },
  { id: 'dress-shoes', slot: 'feet' },
  { id: 'work-boots', slot: 'feet' },
  { id: 'chelsea-boots', slot: 'feet' },
  { id: 'wellington-boots', slot: 'feet' },
  { id: 'hiking-boots', slot: 'feet' },
  { id: 'heeled-shoes', slot: 'feet' },
  { id: 'ballet-flats', slot: 'feet' },
  { id: 'thick-socks', slot: 'feet' },
  { id: 'sport-socks', slot: 'feet' },
  { id: 'gold-neck-chain', slot: 'neck' },
  { id: 'silver-chain', slot: 'neck' },
  { id: 'bead-necklace', slot: 'neck' },
  { id: 'pendant-locket', slot: 'neck' },
  { id: 'neck-tie', slot: 'neck' },
  { id: 'bow-tie', slot: 'neck' },
  { id: 'rubber-glove-pair', slot: 'hands' },
  { id: 'wool-gloves', slot: 'hands' },
  { id: 'leather-gloves', slot: 'hands' },
  { id: 'work-gloves', slot: 'hands' },
  { id: 'wrist-watch', slot: 'hands' },
  { id: 'smart-band', slot: 'hands' },
  { id: 'beaded-bracelet', slot: 'hands' },
  { id: 'umbrella-folding', slot: 'hands' },
];

const MISSING = new Set(MISSING_WEARABLES.map((entry) => entry.id));

/** Whether a shelf may offer this item: anything except a wearable with no model yet. */
export function forSale(itemId: string): boolean {
  return !MISSING.has(itemId);
}
