/**
 * Money, rent and the state of the flat, as numbers.
 *
 * The household owns one balance: rent comes out of it, chores keep the flat
 * out of trouble, and the rules that move either live in
 * `packages/sim/src/economy`.
 */

import { coins } from './money.js';
import type { NeedKey } from './needs.js';

export const ECONOMY = {
  /**
   * In the jar when a demo house opens. Deliberately short of one rent: the
   * week has to be worked, which is the whole game.
   */
  startBalance: coins(250),
  /** Rent, and how often it falls due. A short lease keeps a demo tense. */
  rentAmount: coins(1200),
  rentEveryDays: 7,
  /** Charged on top when rent day passes unpaid. */
  lateFee: coins(180),

  /** Flat cleanliness, 0 to 100, starts respectable and falls from there. */
  startCleanliness: 72,
  /**
   * Points of cleanliness lost per occupant per sim hour. Four raccoons take
   * a tidy flat to grim in about two days, which is roughly how long it takes
   * in real life.
   */
  cleanlinessDropPerOccupantHour: 0.55,
  /** Below this the flat looks bad and sanity suffers; below `grimy` it bites. */
  messyBelow: 50,
  grimyBelow: 25,
  /** Sanity lost per sim hour by everyone home while the flat is grimy. */
  grimySanityPerHour: 2,
  cleanlinessMin: 0,
  cleanlinessMax: 100,
} as const;

export type ChoreId = 'dishes' | 'bins' | 'surfaces' | 'laundry';

export interface ChoreDef {
  readonly id: ChoreId;
  /** Player-facing, twelve words or fewer. */
  readonly label: string;
  /** The interactions that count as having done it. */
  readonly interactionIds: readonly string[];
  /** What finishing it is worth, in Coins as minor units. */
  readonly reward: number;
}

/**
 * Chores keep the flat liveable and pay a little goodwill, but they are not
 * a living: every chore in the flat, every day for a week, still falls short
 * of one rent. Freelance work is what pays the landlord.
 */
export const CHORES: readonly ChoreDef[] = [
  {
    id: 'dishes',
    label: 'The washing up, before it grows a face.',
    interactionIds: ['sink-wash-up'],
    reward: coins(25),
  },
  {
    id: 'bins',
    label: 'The bins. Someone has to, and it is you.',
    interactionIds: ['bins-out'],
    reward: coins(30),
  },
  {
    id: 'surfaces',
    label: 'The surfaces, currently a museum of mugs.',
    interactionIds: ['tidy-surfaces'],
    reward: coins(20),
  },
  {
    id: 'laundry',
    label: 'The laundry mountain. Bring rope.',
    interactionIds: ['laundry-wash', 'laundry-dry', 'laundry-fold'],
    reward: coins(15),
  },
];

/** Copy for the money and flat events. Short, plain, and a little bleak. */
export const ECONOMY_COPY = {
  rentDue: 'Rent day. The jar just got a lot lighter.',
  rentPaid: 'Rent paid. The landlord almost smiled.',
  rentMissed: 'Rent missed. The late fee is not a suggestion.',
  choreDone: 'Chore done. The flat owes you one.',
  flatMessy: 'The flat is turning. You can see the turning.',
  flatGrimy: 'This is no longer a flat. It is a situation.',
} as const;

/**
 * What a roommate is paid for pulling their weight.
 *
 * Chores pay the household jar (see `CHORES` above), and the roommate who
 * actually did one keeps a small cut in their own pocket. That cut is the
 * only money the shell's purse earns, which is why it is a single number
 * here rather than a rule hidden in a screen.
 */
export const PURSE = {
  /** What a new player has in their pocket on the first run. */
  start: coins(320),
  /** Kept by whoever finishes a chore, per chore. */
  choreWage: coins(45),
  /** Paid once for finishing a sim day without the flat going grimy. */
  dayBonus: coins(60),
} as const;

/** One letter for a day's work, read off the numbers the sim reported. */
export type DayGrade = 'S' | 'A' | 'B' | 'C' | 'D';

export interface DayGradeBand {
  readonly grade: DayGrade;
  /** Lowest score, out of 100, that earns this grade. */
  readonly atLeast: number;
  /** One line, twelve words or fewer, said to the player. */
  readonly line: string;
  /**
   * Other ways of saying the same thing. A player finishing seven days in a
   * row should not read the same sentence seven times, so the recap picks
   * one by day number and the whole week reads as if somebody wrote it.
   */
  readonly lines: readonly string[];
}

/**
 * How a day is scored, and what each band is called.
 *
 * The weights add up to 100 and every one of them is something the sim
 * already counts, so a recap never invents a number: chores finished, the
 * state of the flat, the lowest need left standing, and how the rent fund
 * is doing against the next bill.
 */
export const DAY_SCORE_WEIGHTS = {
  chores: 30,
  cleanliness: 25,
  needs: 25,
  rentFund: 20,
} as const;

/** Chores in one day that count as a full house. */
export const DAY_CHORE_TARGET = 4;

export const DAY_GRADES: readonly DayGradeBand[] = [
  {
    grade: 'S',
    atLeast: 90,
    line: 'A perfect day in a flat that does not do perfect.',
    lines: [
      'A perfect day in a flat that does not do perfect.',
      'Nothing broke. Nobody argued. Suspicious.',
      'The flat has never looked like this. Enjoy it.',
    ],
  },
  {
    grade: 'A',
    atLeast: 75,
    line: 'Strong day. Somebody even said thank you.',
    lines: [
      'Strong day. Somebody even said thank you.',
      'Good work. The bins went out on their own schedule.',
      'Clean flat, full fridge, nobody crying. A win.',
    ],
  },
  {
    grade: 'B',
    atLeast: 58,
    line: 'Fine. The flat is still standing and so are you.',
    lines: [
      'Fine. The flat is still standing and so are you.',
      'Not bad. The washing up is only a little behind.',
      'Solid day. One mug remains unexplained.',
    ],
  },
  {
    grade: 'C',
    atLeast: 40,
    line: 'Scraped through. The sink has opinions.',
    lines: [
      'Scraped through. The sink has opinions.',
      'Close one. The bin is starting to take up space.',
      'You got away with it. Again.',
    ],
  },
  {
    grade: 'D',
    atLeast: 0,
    line: 'Rough one. Tomorrow is a fresh pile of dishes.',
    lines: [
      'Rough one. Tomorrow is a fresh pile of dishes.',
      'Hard day. Even the plant looks disappointed.',
      'That went badly. The flat noticed.',
    ],
  },
];

/** Which shelf an item sits on in the corner shop. */
export type ShopCategory = 'food' | 'home' | 'style' | 'kit';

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
    | 'toolbox';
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
];

export function getShopItem(id: string): ShopItemDef | undefined {
  return SHOP_ITEMS.find((item) => item.id === id);
}
