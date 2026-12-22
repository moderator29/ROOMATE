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

import { GOODS_HELD } from './goodsHeld.js';
import { type GoodsHeld, KEPT_LEVEL } from './goodsHold.js';
import { GOODS_MEASURES } from './goodsMeasures.js';
import type { GoodsAisle, GoodsHold, GoodsRow } from './goodsRow.js';
import { HOME_ROWS } from './goodsRowsHome.js';
import { SHOP_ROWS } from './goodsRowsShop.js';
import { sameGood } from './goodsSale.js';
import { GOODS_TONE } from './goodsTones.js';

export type { GoodsAisle, GoodsHold } from './goodsRow.js';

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

/** A thing with a model: its id in the catalogue. */
export type GoodsId = keyof typeof ROWS;
/** The builder's key: one kind of object for each thing. */
export type GoodsKind = `goods-${GoodsId}`;

export interface GoodsProp {
  readonly kind: GoodsKind;
  readonly aisle: GoodsAisle;
  readonly hold: GoodsHold;
  /** Where the paw takes it and what its fingers stop at, measured from the model. */
  readonly held: GoodsHeld;
  /** Kept upright whatever the wrist does. */
  readonly level?: true;
  /** Metres. */
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  /** Triangles drawn near to; the client's test holds the maker to it. */
  readonly triangles: number;
  /** Its colourways as colours, the first being the one a picture is taken in. */
  readonly ways: readonly (readonly string[])[];
}

/** A row nobody has measured yet: the client's test names it. */
const UNMEASURED: GoodsHeld = {
  take: { by: 'two-paw', at: [0, 0, 0] },
  solid: { kind: 'block', size: [0, 0, 0], at: [0, 0, 0] },
};

export const GOODS_IDS = Object.keys(ROWS) as readonly GoodsId[];

export const GOODS_PROPS: Readonly<Record<GoodsId, GoodsProp>> = Object.fromEntries(
  GOODS_IDS.map((id): [GoodsId, GoodsProp] => {
    /* Unmeasured, it is nothing at all, and the client's test says so by name. */
    const measured = GOODS_MEASURES[id] ?? [0, 0, 0, 0];
    const { aisle, hold, ways }: GoodsRow = ROWS[id];
    return [
      id,
      {
        kind: `goods-${id}`,
        aisle,
        hold,
        held: GOODS_HELD[id] ?? UNMEASURED,
        ...(KEPT_LEVEL.has(id) ? { level: true as const } : {}),
        width: measured[0],
        depth: measured[1],
        height: measured[2],
        triangles: measured[3],
        ways: ways.map((way) => way.map((tone) => GOODS_TONE[tone])),
      },
    ];
  }),
) as Record<GoodsId, GoodsProp>;

/** The model of this thing, or undefined when it has none. */
export function goodsProp(itemId: string): GoodsProp | undefined {
  const id = sameGood(itemId);
  return Object.hasOwn(GOODS_PROPS, id) ? GOODS_PROPS[id as GoodsId] : undefined;
}
