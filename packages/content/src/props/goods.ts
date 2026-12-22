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
import type { GoodsAisle, GoodsHold, GoodsRow } from './goodsRow.js';
import { HOME_ROWS } from './goodsRowsHome.js';
import { SHOP_ROWS } from './goodsRowsShop.js';
import { GOODS_TONE } from './goodsTones.js';

export type { GoodsAisle, GoodsHold } from './goodsRow.js';

/** Where a paw takes a thing, for the held-object system. */
export interface GoodsGrip {
  readonly kind: GoodsHold;
  /** Metres from the middle of its footprint on the shelf: x right, y up, z to the front. */
  readonly at: readonly [number, number, number];
  /** Which way is up for the thing while it is held, in its own axes. */
  readonly up: readonly [number, number, number];
}

/** Triangles a thing may be: near the lens, and across the room. */
export const GOODS_BUDGET = { near: 2_000, far: 300 } as const;

/**
 * One bay of shop shelving, in metres at the raccoon's scale: the decks are
 * the height of each shelf's top face, lowest first.
 */
export const GOODS_BAY = {
  width: 1.8,
  depth: 0.4,
  height: 1.54,
  decks: [0.12, 0.47, 0.8, 1.13],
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

const ROWS = { ...HOME_ROWS, ...SHOP_ROWS } as const satisfies Record<string, GoodsRow>;

/**
 * Where the paw goes on things that are not simply taken round the middle:
 * across the half width, up the height, across the half depth, each as a
 * part of the thing's own measured size (so a handle on the right at 0.8 of
 * the half width stays on the handle when the model is remeasured).
 */
const GRIP_AT: Readonly<Record<string, readonly [number, number, number]>> = {
  'mug-set': [0.84, 0.52, 0.3],
  'kettle-fast': [0.78, 0.62, 0],
  'sauce-pan': [0.7, 0.62, 0],
  'frying-pan': [0.72, 0.6, 0],
  'watering-can': [0.82, 0.55, 0],
  'surface-spray': [0, 0.74, -0.2],
  'desk-radio-fm': [0, 0.97, 0],
};

/** Up the height a paw closes round a thing it takes by the body, by grip. */
const GRIP_HEIGHT: Readonly<Record<GoodsHold, number>> = {
  cylinder: 0.5,
  handle: 0.6,
  pinch: 0.5,
  tray: 0,
  'two-paw': 0.4,
};

/** A thing with a model: its id in the catalogue. */
export type GoodsId = keyof typeof ROWS;
/** The builder's key: one kind of object for each thing. */
export type GoodsKind = `goods-${GoodsId}`;

export interface GoodsProp {
  readonly kind: GoodsKind;
  readonly aisle: GoodsAisle;
  readonly hold: GoodsHold;
  /** Where and how it is held. */
  readonly grip: GoodsGrip;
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
    const { aisle, hold, ways }: GoodsRow = ROWS[id];
    const part = GRIP_AT[id] ?? [0, GRIP_HEIGHT[hold], 0];
    return [
      id,
      {
        kind: `goods-${id}`,
        aisle,
        hold,
        grip: {
          kind: hold,
          at: [(part[0] * measured[0]) / 2, part[1] * measured[2], (part[2] * measured[1]) / 2],
          up: [0, 1, 0],
        },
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
  'tool-box': 'tool-box-basic',
  'wall-poster': 'wall-poster-art',
  'warm-bulb': 'warm-bulb-pack',
  'old-camera': 'old-camera-film',
  'hand-torch': 'hand-torch-led',
  'mop-bucket': 'mop-and-bucket',
  'floor-cushion': 'floor-cushion-big',
  'traffic-cone': 'traffic-cone-orange',
  'lucky-key': 'lucky-key-old',
  'old-ticket': 'old-ticket-stub',
  'stopped-clock': 'stopped-clock-old',
  'pair-of-dice': 'dice-set',
  'bottle-cap': 'bottle-cap-jar',
};

/** The model of this thing, or undefined when it has none. */
export function goodsProp(itemId: string): GoodsProp | undefined {
  const id = SAME_AS[itemId] ?? itemId;
  return Object.hasOwn(GOODS_PROPS, id) ? GOODS_PROPS[id as GoodsId] : undefined;
}

/** Whether the game has a model of this thing among the shop's goods. */
export const hasGoodsModel = (itemId: string): boolean => goodsProp(itemId) !== undefined;
