/**
 * Containers: the things in the flat that open, and what a shelf inside one
 * looks like.
 *
 * The founder's complaint, in his own words: *"open fridge it's like it
 * didn't open fridge the fridge don't feel real you get it open fridge
 * supposed to show little things inside the fridge like groceries take food
 * etc"*. A fridge that answers a tap with a progress ring is a button
 * labelled "fridge". This file holds the numbers that turn it into a door
 * with a cold, lit box behind it.
 *
 * Two rules decided here, both from `docs/FEEL.md`:
 *
 * - **A container is only listed if the game can really show what is in
 *   it.** §10: a door that opens onto a joke is worse than no door. The
 *   fridge and the kitchen cupboard are the Chiller and the Shelf, whose
 *   lines live in `packages/sim/src/larder`; the wardrobe holds the clothes
 *   the bag has put away. The kitchen bin has no contents model at all, so
 *   it is deliberately **not** in this table and gets no swing.
 * - **Opening and shutting are two beats, not one.** §2. The door swings
 *   open in `swingSeconds`, stands open while the raccoon is working at it,
 *   waits `lingerSeconds` after he has finished, and then shuts. A door
 *   that snapped back the instant a ring filled was the clearest tell that
 *   nothing had really happened.
 *
 * Nothing here is three.js. A cavity is described as fractions of the
 * object's own width, depth and height, so moving or resizing the fridge in
 * `apartment/flat-3b.ts` moves the shelves and the groceries with it.
 */

import type { CatalogueCategory } from './catalogue/types.js';
import { FOOD_PROPS } from './props/food.js';

/** What a container is filled from. One source, named, never guessed. */
export type ContainerStock =
  /** The larder's cold place. */
  | 'chiller'
  /** The larder's dry place. */
  | 'shelf'
  /** Everything the bag has put away that is not food. */
  | 'wardrobe';

/**
 * The hollow inside a container, as fractions of its own footprint.
 *
 * `floor` and `ceiling` are measured up from the object's underside, as a
 * share of its height; `inset` is how far the carcass walls eat into the
 * width and depth. `shelves` is how many boards divide the cavity, so a
 * fridge with three shelves has three rows to stand things on.
 */
export interface CavityDef {
  readonly floor: number;
  readonly ceiling: number;
  readonly inset: number;
  readonly shelves: number;
  /** How thick a shelf board is, in metres. */
  readonly boardThickness: number;
}

export interface ContainerDef {
  /** The object id in the apartment data. */
  readonly objectId: string;
  /** Where its contents come from. */
  readonly stock: ContainerStock;
  /** How far the door swings, in degrees. Negative swings the other way. */
  readonly swingDegrees: number;
  readonly cavity: CavityDef;
  /** Whether the inside is lit when the door is open. Only the fridge is. */
  readonly lit: boolean;
}

/**
 * How a door behaves. One table, because every door in the flat should feel
 * like the same hand opened it.
 */
export const CONTAINER_TIMING = {
  /** Door open to standing open. Under a beat: see `FEEL.md` §4. */
  swingSeconds: 0.22,
  /** Shutting is slower than opening, the way a real door is let go of. */
  shutSeconds: 0.34,
  /** How long it stands open after the raccoon has finished at it. */
  lingerSeconds: 0.9,
} as const;

/**
 * The containers that open.
 *
 * The kitchen bin, the washing machine and the bedside drawers are not here
 * on purpose: nothing in the game knows what is inside them, so none of them
 * is given a door that implies it does.
 *
 * Nor is the kitchen wall unit, for a plainer reason: it carries no verbs in
 * `apartment/flat-3b.ts`, so a player cannot reach it at all. A door that
 * swings for nobody is the same lie in a quieter voice. It comes back the
 * day the unit is something a raccoon can stand at and open.
 */
export const CONTAINERS: readonly ContainerDef[] = [
  {
    objectId: 'fridge',
    stock: 'chiller',
    // Hinged on its left edge, so it swings out towards the room.
    swingDegrees: -82,
    cavity: { floor: 0.06, ceiling: 0.62, inset: 0.09, shelves: 3, boardThickness: 0.022 },
    lit: true,
  },
  {
    objectId: 'wardrobe-a',
    stock: 'wardrobe',
    swingDegrees: -88,
    cavity: { floor: 0.05, ceiling: 0.95, inset: 0.07, shelves: 3, boardThickness: 0.022 },
    lit: false,
  },
];

export function containerFor(objectId: string): ContainerDef | undefined {
  return CONTAINERS.find((entry) => entry.objectId === objectId);
}

/**
 * The verbs that stand a container's door open while they run.
 *
 * `open` and `check` are a look inside; `raid`, `eat` and `tidy` are a hand
 * reaching in. All of them are things you cannot do through a shut door.
 */
export const OPENING_VERBS: readonly string[] = ['open', 'check', 'raid', 'eat', 'tidy'];

/**
 * How a thing is carried, which decides where it rides on the raccoon.
 *
 * `FEEL.md` §3: *"a box is held with both arms, a mug in one hand"*. A
 * category is enough to decide it — a bottle and a mug are both one-handed,
 * a crate of shopping and a folded coat are not.
 */
export type CarryStyle = 'one-hand' | 'both-arms';

const BOTH_ARMS: readonly CatalogueCategory[] = [
  'furniture',
  'bedding',
  'homeware',
  'plants',
  'clothing',
];

export function carryStyleFor(category: CatalogueCategory): CarryStyle {
  return BOTH_ARMS.includes(category) ? 'both-arms' : 'one-hand';
}

/** Food wider than this, in metres, no paw closes round: a box of cereal, a loaf, a tray of eggs. */
const ARMFUL_FOOD_M = 0.2;

/** How one item is carried: by its size where the food has a real one, else by what kind of thing it is. */
export function carryStyleOf(itemId: string, category: CatalogueCategory): CarryStyle {
  const food = FOOD_PROPS[itemId];
  return food !== undefined && food.width > ARMFUL_FOOD_M ? 'both-arms' : carryStyleFor(category);
}

/** The socket each carry style rides, in the language `wearables.ts` uses. */
export const CARRY_SOCKET: Readonly<Record<CarryStyle, string>> = {
  'one-hand': 'hand-right',
  'both-arms': 'chest',
};

/**
 * What one owned thing is drawn as.
 *
 * Six shapes cover the whole catalogue, which is the point: a shelf of
 * groceries has to read at the three-quarter camera on a phone, and six
 * silhouettes in a handful of colours do that where a hundred unique models
 * would not fit in the budget. The shape says what kind of thing it is; the
 * screens say which one it is by name.
 */
export type ThingShape =
  'tin' | 'bottle' | 'carton' | 'produce' | 'pot' | 'bundle' | 'can' | 'phone';

/**
 * The few things whose silhouette is their own rather than their
 * category's: a drinks can is not a bottle, and a phone in a paw is not a
 * carton. Read before the category (`shapeOfItem`).
 */
const ITEM_SHAPES: Readonly<Record<string, ThingShape>> = {
  'fizz-can': 'can',
  'phone-handset': 'phone',
};

/** The shape of one item: its own, if it has one, otherwise its category's. */
export function shapeOfItem(itemId: string, category: CatalogueCategory): ThingShape {
  return ITEM_SHAPES[itemId] ?? shapeFor(category);
}

const SHAPES: Partial<Record<CatalogueCategory, ThingShape>> = {
  produce: 'produce',
  pantry: 'tin',
  drink: 'bottle',
  readymade: 'carton',
  clothing: 'bundle',
  footwear: 'bundle',
  headwear: 'bundle',
  accessory: 'bundle',
  cleaning: 'bottle',
  beauty: 'bottle',
  kitchen: 'pot',
};

export function shapeFor(category: CatalogueCategory): ThingShape {
  return SHAPES[category] ?? 'carton';
}

/** Roughly how big one of each is, in metres: width, height, depth. */
export const THING_SIZE: Readonly<Record<ThingShape, readonly [number, number, number]>> = {
  tin: [0.07, 0.1, 0.07],
  bottle: [0.065, 0.2, 0.065],
  carton: [0.1, 0.13, 0.07],
  produce: [0.08, 0.08, 0.08],
  pot: [0.13, 0.08, 0.13],
  bundle: [0.14, 0.07, 0.11],
  can: [0.066, 0.122, 0.066],
  phone: [0.072, 0.148, 0.011],
};

/**
 * Three shades per shape, so a shelf of four tins is not four of the same
 * sprite. Which shade a line takes is settled by its item id, so the same
 * jar is the same colour every time the door opens.
 *
 * Read off apartment references 03 to 06: flat, warm, slightly dusty colour,
 * nothing saturated enough to fight the green walls.
 */
export const THING_COLOURS: Readonly<Record<ThingShape, readonly string[]>> = {
  tin: ['#c8a06a', '#b4856a', '#a9a071'],
  bottle: ['#6f9ab4', '#8fb57f', '#c2614a'],
  carton: ['#e2ddcd', '#d8b183', '#cf9d7a'],
  produce: ['#cf5a44', '#4f9a4a', '#f0a92b'],
  pot: ['#f6f4ec', '#dfe3dc', '#eae4d4'],
  bundle: ['#7f97c4', '#7a8b74', '#c2614a'],
  can: ['#d8473b', '#2f7fc1', '#f0b429'],
  phone: ['#22262b', '#2b2f36', '#1d2a3a'],
};

/**
 * How a round thing sits in one paw. A paw closes round a can: its length
 * runs across the knuckles, top up past the thumb, and its middle is a
 * paw's thickness in front of the palm. Hung straight off the hand instead,
 * a can pointed out along the fingers like a stick. Metres, in the hand's
 * own frame: `palm` out in front of the palm, `fingers` along them toward
 * the tips; `below` is the share of its length under the paw, held low so
 * the rim clears the paw on its way to the lips. Shapes not listed (a
 * phone, a bundle) hang as they are.
 */
export interface PawGrip {
  readonly palm: number;
  readonly fingers: number;
  readonly below: number;
}

export const PAW_GRIP: Partial<Readonly<Record<ThingShape, PawGrip>>> = {
  can: { palm: 0.03, fingers: 0.035, below: 0.45 },
  tin: { palm: 0.048, fingers: 0.035, below: 0.45 },
  bottle: { palm: 0.045, fingers: 0.035, below: 0.35 },
};
