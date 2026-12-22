/**
 * The shop's goods the game has a real model of, by the id `buyable` knows
 * them by: the mugs, bottles, lamps, pots and plants that fill a shelf.
 *
 * A row is the claim that the model is of that thing and nothing else. The
 * shapes are built in the client's `scene/props/goods`, one maker for each
 * row here; the sizes and weights beside them are measured from those makers
 * by `pnpm goods:measure` (`goodsMeasures.ts`) and a test holds the two
 * together. A thing with no row has no model and is not put on a shelf.
 *
 * Sizes are metres at the raccoon's scale, like the food: what is held is a
 * little larger than life so that it fills a paw; what stands on the floor
 * follows the flat's furniture.
 */

import { GOODS_MEASURES } from './goodsMeasures.js';
import { GOODS_TONE, type GoodsTone } from './goodsTones.js';

/** Which part of a shop a thing is shelved in. */
export type GoodsAisle =
  | 'kitchen'
  | 'home'
  | 'soft'
  | 'plants'
  | 'cleaning'
  | 'bath'
  | 'tech'
  | 'tools'
  | 'desk'
  | 'hobby'
  | 'travel'
  | 'odd';

/**
 * How a paw takes it (the five grips of the held-object plan): round its
 * side, by its handle, between thumb and fingers, flat on a palm, or in both.
 */
export type GoodsHold = 'wrap' | 'handle' | 'pinch' | 'tray' | 'both';

/** Triangles a thing may be: near the lens, and across the room. */
export const GOODS_BUDGET = { near: 2_000, far: 300 } as const;

/**
 * One bay of shop shelving, in metres at the raccoon's scale: the decks are
 * the height of each shelf's top face, lowest first.
 */
export const GOODS_BAY = {
  width: 1.8,
  depth: 0.4,
  height: 1.52,
  decks: [0.14, 0.47, 0.8, 1.13],
  /** Thickness of a shelf, a side panel and the back. */
  board: 0.024,
  side: 0.03,
  back: 0.018,
  /** Air between two things side by side, and between a row and the one behind. */
  gap: 0.022,
  rowGap: 0.014,
  /** The widest a thing may be and still be given a second facing. */
  facingUnder: 0.14,
  /** Radians a thing may be turned off square, so a shelf is not a parade. */
  jitter: 0.07,
} as const;

interface Row {
  readonly aisle: GoodsAisle;
  readonly hold: GoodsHold;
  /** Its colourways: the body's colour first, then what trims it. Two to four. */
  readonly ways: readonly (readonly GoodsTone[])[];
}

const row = (
  aisle: GoodsAisle,
  hold: GoodsHold,
  ...ways: readonly (readonly GoodsTone[])[]
): Row => ({ aisle, hold, ways });

const ROWS = {
  /* Kitchen. */
  'mug-set': row(
    'kitchen',
    'handle',
    ['cream', 'white'],
    ['sage', 'white'],
    ['terracotta', 'white'],
    ['ink', 'white'],
  ),
  'bowl-set': row('kitchen', 'both', ['white', 'sage'], ['cream', 'terracotta'], ['blue', 'ink']),
  'plate-set': row('kitchen', 'both', ['white', 'ink'], ['cream', 'ochre'], ['sage', 'deepSage']),
  'glass-set': row('kitchen', 'wrap', ['glass', 'white'], ['blue', 'white']),
  'kettle-fast': row(
    'kitchen',
    'handle',
    ['steel', 'black'],
    ['cream', 'oak'],
    ['sage', 'black'],
    ['terracotta', 'black'],
  ),
  'toaster-two': row(
    'kitchen',
    'both',
    ['cream', 'charcoal'],
    ['sage', 'charcoal'],
    ['charcoal', 'steel'],
    ['tomato', 'charcoal'],
  ),
  'sauce-pan': row('kitchen', 'handle', ['steel', 'black'], ['copper', 'black'], ['ink', 'black']),
  'cook-pot-big': row(
    'kitchen',
    'both',
    ['terracotta', 'cream'],
    ['ink', 'cream'],
    ['steel', 'steel'],
    ['sage', 'cream'],
  ),
  'frying-pan': row(
    'kitchen',
    'handle',
    ['charcoal', 'black'],
    ['copper', 'oak'],
    ['steel', 'black'],
  ),
  'lunch-flask': row(
    'kitchen',
    'wrap',
    ['ink', 'steel'],
    ['sage', 'steel'],
    ['ochre', 'steel'],
    ['tomato', 'steel'],
  ),
  /* Cleaning. */
  'washing-up-liquid': row(
    'cleaning',
    'wrap',
    ['leafLight', 'white'],
    ['lemon', 'white'],
    ['sky', 'white'],
  ),
  'surface-spray': row(
    'cleaning',
    'handle',
    ['sky', 'white'],
    ['blush', 'white'],
    ['leafLight', 'white'],
  ),
  'bleach-bottle': row(
    'cleaning',
    'wrap',
    ['white', 'sky'],
    ['white', 'tomato'],
    ['cream', 'teal'],
  ),
  'laundry-powder': row(
    'cleaning',
    'both',
    ['sky', 'white'],
    ['lemon', 'white'],
    ['blush', 'white'],
  ),
  'dish-sponges': row(
    'cleaning',
    'pinch',
    ['lemon', 'deepSage'],
    ['blush', 'graphite'],
    ['blue', 'ink'],
  ),
  /* Home. */
  'candle-set': row('home', 'wrap', ['wax', 'oat'], ['blush', 'clay'], ['sage', 'deepSage']),
  'reed-diffuser': row('home', 'wrap', ['amber', 'oat'], ['glass', 'cream'], ['plum', 'blush']),
  'vase-tall': row(
    'home',
    'wrap',
    ['cream', 'clay'],
    ['terracotta', 'clay'],
    ['ink', 'clay'],
    ['sage', 'clay'],
  ),
  'wall-clock-round': row(
    'home',
    'both',
    ['black', 'brass'],
    ['oak', 'black'],
    ['white', 'steel'],
    ['terracotta', 'black'],
  ),
  'photo-frames': row(
    'home',
    'pinch',
    ['oak', 'paper'],
    ['black', 'paper'],
    ['brass', 'paper'],
    ['white', 'paper'],
  ),
  'framed-print': row(
    'home',
    'both',
    ['oak', 'paper'],
    ['black', 'paper'],
    ['white', 'paper'],
    ['walnut', 'paper'],
  ),
  'bedside-lamp': row(
    'home',
    'wrap',
    ['cream', 'oat', 'brass'],
    ['sage', 'white', 'brass'],
    ['ink', 'oat', 'brass'],
    ['terracotta', 'cream', 'black'],
  ),
  'storage-boxes': row(
    'home',
    'both',
    ['oat', 'walnut'],
    ['sage', 'walnut'],
    ['ink', 'oak'],
    ['blush', 'oak'],
  ),
  /* Soft goods. */
  'cushion-pair': row(
    'soft',
    'both',
    ['terracotta', 'cream'],
    ['sage', 'oat'],
    ['ink', 'ochre'],
    ['blush', 'plum'],
  ),
  'towel-set': row(
    'soft',
    'both',
    ['white', 'sand'],
    ['sage', 'white'],
    ['blue', 'white'],
    ['clay', 'white'],
  ),
  /* Plants. */
  'small-succulent': row(
    'plants',
    'wrap',
    ['white', 'leafLight'],
    ['terracotta', 'leaf'],
    ['ink', 'sage'],
  ),
  'desk-cactus': row('plants', 'wrap', ['pot', 'leaf'], ['white', 'leafDark'], ['ochre', 'leaf']),
  'herb-pots': row('plants', 'both', ['white', 'oak'], ['pot', 'oak'], ['sage', 'walnut']),
  'plant-pot-clay': row('plants', 'both', ['pot', 'pot'], ['clay', 'clay'], ['white', 'oat']),
  'watering-can': row(
    'plants',
    'handle',
    ['sage', 'brass'],
    ['ochre', 'black'],
    ['steel', 'steel'],
    ['tomato', 'black'],
  ),
  /* Tech. */
  'bluetooth-speaker-small': row(
    'tech',
    'wrap',
    ['charcoal', 'black'],
    ['sage', 'cream'],
    ['terracotta', 'cream'],
    ['ink', 'ochre'],
  ),
  'desk-radio-fm': row(
    'tech',
    'handle',
    ['cream', 'oak'],
    ['sage', 'oak'],
    ['terracotta', 'walnut'],
    ['charcoal', 'walnut'],
  ),
} as const satisfies Record<string, Row>;

/** A thing with a model: its id in the catalogue. */
export type GoodsId = keyof typeof ROWS;
/** The builder's key: one kind of object for each thing. */
export type GoodsKind = `goods-${GoodsId}`;

export interface GoodsProp {
  readonly kind: GoodsKind;
  readonly aisle: GoodsAisle;
  readonly hold: GoodsHold;
  /** Metres. */
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  /** Triangles drawn near to; the client's test holds the maker to it. */
  readonly triangles: number;
  /** Its colourways as colours, the first being the one a picture is taken in. */
  readonly ways: readonly (readonly string[])[];
}

export const GOODS_IDS = Object.keys(ROWS) as readonly GoodsId[];

export const GOODS_PROPS: Readonly<Record<GoodsId, GoodsProp>> = Object.fromEntries(
  GOODS_IDS.map((id): [GoodsId, GoodsProp] => {
    /* Unmeasured, it is nothing at all, and the client's test says so by name. */
    const measured = GOODS_MEASURES[id] ?? [0, 0, 0, 0];
    const { aisle, hold, ways }: Row = ROWS[id];
    return [
      id,
      {
        kind: `goods-${id}`,
        aisle,
        hold,
        width: measured[0],
        depth: measured[1],
        height: measured[2],
        triangles: measured[3],
        ways: ways.map((way) => way.map((tone) => GOODS_TONE[tone])),
      },
    ];
  }),
) as Record<GoodsId, GoodsProp>;

/**
 * Things the corner shop sells under an id of its own that are the same
 * object as one in the catalogue.
 */
const SAME_AS: Readonly<Record<string, GoodsId>> = {
  'fast-kettle': 'kettle-fast',
  'bluetooth-speaker': 'bluetooth-speaker-small',
  'desk-radio': 'desk-radio-fm',
};

/** The model of this thing, or undefined when it has none. */
export function goodsProp(itemId: string): GoodsProp | undefined {
  const id = SAME_AS[itemId] ?? itemId;
  return Object.hasOwn(GOODS_PROPS, id) ? GOODS_PROPS[id as GoodsId] : undefined;
}

/** Whether the game has a model of this thing among the shop's goods. */
export const hasGoodsModel = (itemId: string): boolean => goodsProp(itemId) !== undefined;
