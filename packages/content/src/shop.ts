/**
 * The corner shop's catalogue.
 *
 * Every price, every shelf and everything an item does when it is used. It
 * lived in `economy.ts` while it was a dozen lines; it is a shop now, so it
 * has its own file and the rent rules have theirs.
 *
 * Rules this file keeps:
 * - A price is written with `coins()`, in minor units, never a bare number.
 * - Nothing here costs real money and nothing is a loot box: the price is on
 *   the tile before the player taps it.
 * - A consumable carries a `use` block; a keepsake does not, and the flat
 *   tells the player so rather than quietly deleting it.
 * - Prices are set against the purse in `economy.ts`: a snack is pocket
 *   change, a hero item is two or three good days of chores.
 */

import { coins } from './money.js';
import type { NeedKey } from './needs.js';

/** Which shelf an item sits on in the corner shop. */
export type ShopCategory = 'food' | 'home' | 'style' | 'kit' | 'tech' | 'odd';

export interface ShopItemDef {
  readonly id: string;
  /** Three or four words at most: it sits on a tile. */
  readonly name: string;
  /** What it does for you. Twelve words or fewer. */
  readonly line: string;
  readonly category: ShopCategory;
  /** Price in minor units. */
  readonly price: number;
  /**
   * The icon the shop draws, by name. Content never holds a drawing, so the
   * screen maps this to a Lucide glyph.
   */
  readonly icon:
    | 'noodles'
    | 'coffee'
    | 'snack'
    | 'lamp'
    | 'plant'
    | 'rug'
    | 'cap'
    | 'shades'
    | 'chain'
    | 'gloves'
    | 'speaker'
    | 'toolbox'
    | 'kettle'
    | 'radio'
    | 'torch'
    | 'battery'
    | 'camera'
    | 'headphones'
    | 'cone'
    | 'key'
    | 'ticket'
    | 'clock'
    | 'dice'
    | 'umbrella'
    | 'bucket'
    | 'soap'
    | 'bulb'
    | 'cushion'
    | 'poster'
    | 'bottle'
    | 'cheese'
    | 'pizza'
    | 'icecream'
    | 'slippers';
  /** True for a thing you use up, false for a thing you keep. */
  readonly consumable: boolean;
  /**
   * What using one does to the raccoon holding it, and what he says about
   * it. Only consumables carry this; a rug does nothing when you "use" it.
   *
   * The numbers are deliberately smaller than the flat's own interactions:
   * cooking a proper meal is worth more than a pot of noodles, so the shop
   * is a convenience, never the efficient way to live.
   */
  readonly use?: {
    readonly needDeltas: Partial<Record<NeedKey, number>>;
    /** Twelve words or fewer: it is a speech bubble. */
    readonly line: string;
  };
}

/** What the game says when using an item cannot do anything. */
export const ITEM_USE_REFUSAL = {
  none: 'You have none left.',
  noEffect: 'That is for keeping, not for using.',
  full: 'No point. You are fine as you are.',
} as const;

export const SHOP_CATEGORY_LABEL: Readonly<Record<ShopCategory, string>> = {
  food: 'Food',
  home: 'Home',
  style: 'Style',
  kit: 'Kit',
  tech: 'Tech',
  odd: 'Oddities',
};

/** One line per shelf, so the shop says what it is selling you. */
export const SHOP_CATEGORY_LINE: Readonly<Record<ShopCategory, string>> = {
  food: 'Eat now, regret later. Fills the raccoon.',
  home: 'Things that make the flat less of a crime scene.',
  style: 'Nobody needs it. Everybody notices it.',
  kit: 'Tools. They make the chores hurt less.',
  tech: 'Plugs in, lights up, usually works.',
  odd: 'Found behind the bins. Priced accordingly.',
};

/**
 * The corner shop's stock for Gate 1.
 *
 * Prices are set against the purse: a snack is pocket change, a hero item is
 * two or three good days. Nothing here is a loot box and nothing costs real
 * money.
 */
export const SHOP_ITEMS: readonly ShopItemDef[] = [
  {
    id: 'instant-noodles',
    name: 'Instant noodles',
    line: 'Three minutes, one pan, no questions.',
    category: 'food',
    price: coins(35),
    icon: 'noodles',
    consumable: true,
    use: {
      needDeltas: { hunger: 34, sanity: -2 },
      line: 'Noodles. Not dinner, but it stops the growling.',
    },
  },
  {
    id: 'good-coffee',
    name: 'Proper coffee',
    line: 'The bag you hide behind the cereal.',
    category: 'food',
    price: coins(70),
    icon: 'coffee',
    consumable: true,
    use: {
      needDeltas: { energy: 26, sanity: 4 },
      line: 'That is better. The day can start now.',
    },
  },
  {
    id: 'biscuit-tin',
    name: 'Biscuit tin',
    line: 'Lockable. The others will find a way.',
    category: 'food',
    price: coins(95),
    icon: 'snack',
    consumable: true,
    use: {
      needDeltas: { hunger: 16, sanity: 9 },
      line: 'One biscuit. Fine, three. Nobody was counting.',
    },
  },
  {
    id: 'desk-lamp',
    name: 'Desk lamp',
    line: 'Warm light for the corner you work in.',
    category: 'home',
    price: coins(180),
    icon: 'lamp',
    consumable: false,
  },
  {
    id: 'house-plant',
    name: 'House plant',
    line: 'Hard to kill. You will try anyway.',
    category: 'home',
    price: coins(140),
    icon: 'plant',
    consumable: false,
  },
  {
    id: 'hall-rug',
    name: 'Hall rug',
    line: 'Hides the floor and most of the evidence.',
    category: 'home',
    price: coins(260),
    icon: 'rug',
    consumable: false,
  },
  {
    id: 'flat-cap',
    name: 'Flat cap',
    line: 'For looking like you have a plan.',
    category: 'style',
    price: coins(120),
    icon: 'cap',
    consumable: false,
  },
  {
    id: 'dark-shades',
    name: 'Dark shades',
    line: 'Indoors, at night. Nobody asks twice.',
    category: 'style',
    price: coins(160),
    icon: 'shades',
    consumable: false,
  },
  {
    id: 'gold-chain',
    name: 'Gold chain',
    line: 'Rent money, worn around the neck.',
    category: 'style',
    price: coins(420),
    icon: 'chain',
    consumable: false,
  },
  {
    id: 'rubber-gloves',
    name: 'Rubber gloves',
    line: 'Washing up stops being a tragedy.',
    category: 'kit',
    price: coins(110),
    icon: 'gloves',
    consumable: false,
  },
  {
    id: 'bluetooth-speaker',
    name: 'Small speaker',
    line: 'Loud enough to start a conversation.',
    category: 'kit',
    price: coins(240),
    icon: 'speaker',
    consumable: false,
  },
  {
    id: 'tool-box',
    name: 'Tool box',
    line: 'Mostly a hammer and some hope.',
    category: 'kit',
    price: coins(300),
    icon: 'toolbox',
    consumable: false,
  },
  {
    id: 'cheese-slice',
    name: 'Suspicious cheese',
    line: 'Found it. Kept it. Would do it again.',
    category: 'food',
    price: coins(20),
    icon: 'cheese',
    consumable: true,
    use: {
      needDeltas: { hunger: 14, hygiene: -3 },
      line: 'It was fine. Mostly fine.',
    },
  },
  {
    id: 'cold-pizza',
    name: 'Cold pizza slice',
    line: 'Last night, in a box, still loyal.',
    category: 'food',
    price: coins(55),
    icon: 'pizza',
    consumable: true,
    use: {
      needDeltas: { hunger: 28, sanity: 6 },
      line: 'Cold pizza. Somehow better than hot.',
    },
  },
  {
    id: 'ice-cream-tub',
    name: 'Ice cream tub',
    line: 'For the nights the rent wins.',
    category: 'food',
    price: coins(130),
    icon: 'icecream',
    consumable: true,
    use: {
      needDeltas: { hunger: 20, sanity: 16, energy: -4 },
      line: 'Straight from the tub. No bowl, no shame.',
    },
  },
  {
    id: 'floor-cushion',
    name: 'Floor cushion',
    line: 'A chair for people without chairs.',
    category: 'home',
    price: coins(150),
    icon: 'cushion',
    consumable: false,
  },
  {
    id: 'wall-poster',
    name: 'Big poster',
    line: 'Covers the hole somebody put there.',
    category: 'home',
    price: coins(90),
    icon: 'poster',
    consumable: false,
  },
  {
    id: 'warm-bulb',
    name: 'Warm bulb',
    line: 'The flat stops looking like an office.',
    category: 'home',
    price: coins(70),
    icon: 'bulb',
    consumable: false,
  },
  {
    id: 'house-slippers',
    name: 'House slippers',
    line: 'The floor is cold and you have given up.',
    category: 'style',
    price: coins(75),
    icon: 'slippers',
    consumable: false,
  },
  {
    id: 'rain-umbrella',
    name: 'Umbrella',
    line: 'Half broken, fully committed.',
    category: 'style',
    price: coins(85),
    icon: 'umbrella',
    consumable: false,
  },
  {
    id: 'good-headphones',
    name: 'Big headphones',
    line: 'The flat goes quiet. So do the arguments.',
    category: 'tech',
    price: coins(390),
    icon: 'headphones',
    consumable: false,
  },
  {
    id: 'desk-radio',
    name: 'Kitchen radio',
    line: 'Somebody talking while you wash up.',
    category: 'tech',
    price: coins(210),
    icon: 'radio',
    consumable: false,
  },
  {
    id: 'fast-kettle',
    name: 'Fast kettle',
    line: 'Boils before you change your mind.',
    category: 'tech',
    price: coins(260),
    icon: 'kettle',
    consumable: false,
  },
  {
    id: 'old-camera',
    name: 'Old camera',
    line: 'Proof the flat was once clean.',
    category: 'tech',
    price: coins(340),
    icon: 'camera',
    consumable: false,
  },
  {
    id: 'spare-batteries',
    name: 'Spare batteries',
    line: 'For the thing that always dies first.',
    category: 'tech',
    price: coins(45),
    icon: 'battery',
    consumable: true,
    use: {
      needDeltas: { sanity: 8 },
      line: 'It works again. Small wins count.',
    },
  },
  {
    id: 'hand-torch',
    name: 'Hand torch',
    line: 'For the fuse box and the fridge at night.',
    category: 'kit',
    price: coins(130),
    icon: 'torch',
    consumable: false,
  },
  {
    /* Bought by the sensible one after a fridge raid (`comedy/`): a real purchase. */
    id: 'fridge-lock',
    name: 'Fridge lock',
    line: 'Trust, but with a combination.',
    category: 'kit',
    price: coins(90),
    icon: 'toolbox',
    consumable: false,
  },
  {
    id: 'mop-bucket',
    name: 'Mop and bucket',
    line: 'The floor finally has a future.',
    category: 'kit',
    price: coins(170),
    icon: 'bucket',
    consumable: false,
  },
  {
    id: 'good-soap',
    name: 'Proper soap',
    line: 'Smells like somebody who has a plan.',
    category: 'kit',
    price: coins(60),
    icon: 'soap',
    consumable: true,
    use: {
      needDeltas: { hygiene: 24, sanity: 4 },
      line: 'Clean paws. The day improves.',
    },
  },
  {
    id: 'traffic-cone',
    name: 'Traffic cone',
    line: 'Nobody asks where it came from.',
    category: 'odd',
    price: coins(40),
    icon: 'cone',
    consumable: false,
  },
  {
    id: 'lucky-key',
    name: 'Key to nothing',
    line: 'Opens no door you have ever found.',
    category: 'odd',
    price: coins(25),
    icon: 'key',
    consumable: false,
  },
  {
    id: 'old-ticket',
    name: 'Old ticket stub',
    line: 'A night you only half remember.',
    category: 'odd',
    price: coins(15),
    icon: 'ticket',
    consumable: false,
  },
  {
    id: 'stopped-clock',
    name: 'Stopped clock',
    line: 'Right twice a day, like everyone here.',
    category: 'odd',
    price: coins(110),
    icon: 'clock',
    consumable: false,
  },
  {
    id: 'pair-of-dice',
    name: 'Pair of dice',
    line: 'For arguments that need settling.',
    category: 'odd',
    price: coins(35),
    icon: 'dice',
    consumable: false,
  },
  {
    id: 'bottle-cap',
    name: 'Bottle cap hoard',
    line: 'Shiny. Worthless. Yours.',
    category: 'odd',
    price: coins(10),
    icon: 'bottle',
    consumable: false,
  },
];

export function getShopItem(id: string): ShopItemDef | undefined {
  return SHOP_ITEMS.find((item) => item.id === id);
}
