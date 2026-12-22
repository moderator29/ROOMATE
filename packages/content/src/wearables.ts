/**
 * What a raccoon is wearing, and which shop items can be worn.
 *
 * The founder's complaint, in his words: *"wearing a slippers should be
 * wearing it not just stuffs"*. The shop has sold a flat cap, dark shades, a
 * gold chain and rubber gloves since the catalogue was written, and buying
 * one has never changed what anybody looks like — it added a row to a list.
 *
 * This is the seam that fixes that, and it is deliberately the smallest
 * thing that can sit between three lanes without any of them owning it:
 *
 * - `packages/content` (here) says which slots exist and what fills them.
 * - The scene puts a model on the socket a slot names. It never reads prices.
 * - The screens show a wardrobe and a shop preview. They never read bones.
 *
 * Content holds no drawing and no three.js, so a slot names a **socket** in
 * plain language — `eyes`, `neck`, `feet` — and the rig decides which joint
 * that is. That keeps this file true whatever the skeleton turns out to be.
 */

import { catalogueItem } from './catalogue/index.js';
import { SHOP_ITEMS } from './shop.js';
import { WORN_MODELS, type WornModels } from './wornModels.js';

/** Where a worn thing sits. One item per slot: putting one on takes the last one off. */
export type WearSlot =
  | 'head'
  | 'face'
  | 'neck'
  | 'body'
  /** A jacket or a coat, over whatever is on the body. */
  | 'outer'
  | 'back'
  | 'legs'
  | 'hands'
  | 'feet';

/** Every slot, in the order a wardrobe screen should list them: top down. */
export const WEAR_SLOTS: readonly WearSlot[] = [
  'head',
  'face',
  'neck',
  'body',
  'outer',
  'back',
  'legs',
  'hands',
  'feet',
] as const;

/** What a wardrobe calls each slot. Short: these are tabs on a phone. */
export const SLOT_LABEL: Readonly<Record<WearSlot, string>> = {
  head: 'Head',
  face: 'Face',
  neck: 'Neck',
  body: 'Body',
  outer: 'Jacket',
  back: 'Back',
  legs: 'Legs',
  hands: 'Hands',
  feet: 'Feet',
};

/** The empty state for each slot, so a wardrobe never shows a blank tile. */
export const SLOT_EMPTY: Readonly<Record<WearSlot, string>> = {
  head: 'Nothing on your head',
  face: 'Nothing on your face',
  neck: 'Nothing round your neck',
  body: 'Nothing over your fur',
  outer: 'No jacket on',
  back: 'Nothing on your back',
  legs: 'Nothing on your legs',
  hands: 'Bare paws',
  feet: 'Barefoot',
};

/**
 * The socket on the rig a slot hangs from, named for a part of the animal
 * rather than a joint in a file. The scene maps these to the skeleton once,
 * in one place, so a re-rigged character costs one lookup table and not a
 * rewrite of the catalogue.
 */
export const SLOT_SOCKET: Readonly<Record<WearSlot, string>> = {
  head: 'head-top',
  face: 'eyes',
  neck: 'neck',
  body: 'chest',
  /* Over the top, on the same part of the animal. */
  outer: 'chest',
  /*
   * A bag rides the spine rather than the shoulders: the rigs carry no
   * shoulder joint a strap could hang from, and the spine is what leans when
   * a raccoon walks, which is the movement a pack on the back has to take.
   */
  back: 'back',
  legs: 'hips',
  hands: 'hand-right',
  feet: 'feet',
};

export interface WearableDef {
  /** The shop item this is. Wearables are not a second catalogue. */
  readonly itemId: string;
  readonly slot: WearSlot;
}

/**
 * Which shop items can be worn.
 *
 * Only things the shop already sells. Adding a wearable is one line here plus
 * its shop entry, never a parallel catalogue — there is one list of things
 * that exist in the game and one wallet that buys them.
 */
export const WEARABLES: readonly WearableDef[] = [
  { itemId: 'flat-cap', slot: 'head' },
  { itemId: 'dark-shades', slot: 'face' },
  { itemId: 'gold-chain', slot: 'neck' },
  { itemId: 'rubber-gloves', slot: 'hands' },
  { itemId: 'good-headphones', slot: 'head' },
  { itemId: 'rain-umbrella', slot: 'hands' },
  { itemId: 'house-slippers', slot: 'feet' },
];

/** What is in each slot right now. A missing key is an empty slot. */
export type Outfit = Readonly<Partial<Record<WearSlot, string>>>;

/** Nothing on. The starting outfit, and what a wardrobe's "take it all off" gives. */
export const BARE: Outfit = {};

/** The wearable an item is, or undefined when it is not something you put on. */
export function wearableFor(itemId: string): WearableDef | undefined {
  return WEARABLES.find((w) => w.itemId === itemId);
}

/** Whether the shop item can be worn at all. */
export function isWearable(itemId: string): boolean {
  return wearableFor(itemId) !== undefined;
}

/** Everything that can go in one slot, for a wardrobe's tab. */
export function wearablesForSlot(slot: WearSlot): readonly WearableDef[] {
  return WEARABLES.filter((w) => w.slot === slot);
}

/**
 * The slot a thing is kept in, by either list that can say: the corner
 * shop's own wearables first, then the catalogue.
 */
function slotOf(itemId: string): WearSlot | undefined {
  return wearableFor(itemId)?.slot ?? catalogueItem(itemId)?.wearSlot;
}

/**
 * Every slot a worn thing fills: the one it is kept in first, then any
 * others its model's manifest names. Empty for a thing that is not worn.
 */
export function slotsOf(itemId: string, models: WornModels = WORN_MODELS): readonly WearSlot[] {
  const slot = slotOf(itemId);
  if (slot === undefined) return [];
  return [slot, ...(models[itemId]?.slots ?? []).filter((extra) => extra !== slot)];
}

/**
 * What comes off when this goes on, as item ids.
 *
 * Anything sharing a slot with it, either way round: a suit takes off the
 * top and the trousers whose slots it fills, and trousers take off a suit
 * that fills the legs, because half a suit is not a thing a raccoon wears.
 */
export function takenOffBy(
  outfit: Outfit,
  itemId: string,
  models: WornModels = WORN_MODELS,
): readonly string[] {
  const taking = new Set(slotsOf(itemId, models));
  return worn(outfit)
    .map((entry) => entry.itemId)
    .filter(
      (wornId) => wornId !== itemId && slotsOf(wornId, models).some((slot) => taking.has(slot)),
    );
}

/**
 * An outfit from a save, with everything in the slot it is kept in today.
 *
 * A thing can move: a rain coat was filed under `body` until jackets had a
 * slot of their own. Read as it was written, that save says the coat is
 * missing while it hangs in the wardrobe. An id nothing knows stays where it
 * was, so a caller can still say what is gone.
 */
export function refiled(outfit: Outfit): Outfit {
  const next: Partial<Record<WearSlot, string>> = {};
  for (const entry of worn(outfit)) {
    const slot = slotOf(entry.itemId) ?? entry.slot;
    if (next[slot] === undefined) next[slot] = entry.itemId;
  }
  return next;
}

/** `equip` against a given registry of fitted models, for the rules' own tests. */
export function equipIn(models: WornModels, outfit: Outfit, itemId: string): Outfit {
  const slot = slotOf(itemId);
  if (slot === undefined) return outfit;
  if (outfit[slot] === itemId) return outfit;
  const off = new Set(takenOffBy(outfit, itemId, models));
  const next: Partial<Record<WearSlot, string>> = {};
  for (const entry of worn(outfit)) {
    if (!off.has(entry.itemId)) next[entry.slot] = entry.itemId;
  }
  next[slot] = itemId;
  return next;
}

/**
 * Put an item on.
 *
 * Returns the outfit unchanged when the item is not worn at all, so a caller
 * can route every "use this" through here without testing first. Anything
 * the catalogue or the corner shop gives a slot can be put on, garments
 * included; whether it is drawn or sold is not this function's business.
 * Whatever it shares a slot with comes off (`takenOffBy`): a raccoon has one
 * head, and a suit is a top and trousers at once.
 */
export function equip(outfit: Outfit, itemId: string): Outfit {
  return equipIn(WORN_MODELS, outfit, itemId);
}

/** Take whatever is in a slot off. Taking off an empty slot is not an error. */
export function unequip(outfit: Outfit, slot: WearSlot): Outfit {
  if (outfit[slot] === undefined) return outfit;
  const next = { ...outfit };
  delete next[slot];
  return next;
}

/** Whether this exact item is being worn right now. */
export function isWearing(outfit: Outfit, itemId: string): boolean {
  const slot = slotOf(itemId);
  return slot !== undefined && outfit[slot] === itemId;
}

/**
 * Every slot that is filled, top down, with what fills it.
 *
 * The scene walks this to decide what to hang on the rig, and the wardrobe
 * walks it to draw the summary. One order, so the two never disagree.
 */
export function worn(outfit: Outfit): readonly { slot: WearSlot; itemId: string }[] {
  const out: { slot: WearSlot; itemId: string }[] = [];
  for (const slot of WEAR_SLOTS) {
    const itemId = outfit[slot];
    if (itemId !== undefined) out.push({ slot, itemId });
  }
  return out;
}

/**
 * The name of what is in a slot, for a screen to print.
 *
 * Reads the shop's own name so a wearable is never named twice and the two
 * spellings can never drift apart.
 */
export function slotSummary(outfit: Outfit, slot: WearSlot): string {
  const itemId = outfit[slot];
  if (itemId === undefined) return SLOT_EMPTY[slot];
  return SHOP_ITEMS.find((item) => item.id === itemId)?.name ?? SLOT_EMPTY[slot];
}
