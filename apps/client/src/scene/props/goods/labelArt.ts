/**
 * What is printed on the shop's goods. Every word is ours: the makers are
 * the game's own shops (`packages/content/src/brands`), nothing is a real
 * brand, a country or a currency, and the remarks are in the flat's voice.
 *
 * Most labels are dark ink on white paper, so the thing that wears one can
 * tint the paper its own colour and one label serves every colourway.
 */

import { SHEET_SIDE } from '../goodsPaper.ts';
import {
  bubbles,
  carton,
  drop,
  flame,
  product,
  SHEET_UNIT,
  spark,
  type Spec,
  sprig,
  tag,
} from './labelPen.ts';
import {
  arches,
  clockFace,
  dial,
  frond,
  hills,
  moon,
  snapshot,
  ticket,
  weave,
} from './labelPrints.ts';
import { SHOP_LABELS } from './labelShop.ts';

export interface Label extends Spec {
  /** Column and row on the sheet, in units. */
  readonly at: readonly [number, number];
}

const SPECS = {
  /* Aisle Nine: under the sink. */
  dishes: {
    size: [2, 2],
    draw: product('DISHES', bubbles),
  },
  surfaces: {
    size: [2, 2],
    draw: product('SURFACES', spark),
  },
  bleach: { size: [2, 2], draw: product('BLEACH', drop) },
  powder: {
    size: [3, 3],
    draw: carton('Aisle Nine', ['LAUNDRY', 'POWDER'], 'Whites. In theory.', bubbles),
  },
  /* Nestwell: the flat. */
  candleNight: {
    size: [2, 2],
    draw: product('QUIET NIGHT', flame),
  },
  candleClean: {
    size: [2, 2],
    draw: product('CLEAN FLAT', flame),
  },
  cedar: { size: [2, 2], draw: product('CEDAR', sprig) },
  /* Late Bloom: what grows. */
  basil: { size: [2, 1], draw: tag('BASIL') },
  mint: { size: [2, 1], draw: tag('MINT') },
  chives: { size: [2, 1], draw: tag('CHIVES') },
  /* Pocket Stop: plugs in. */
  mine: { size: [2, 1], draw: tag('MINE') },
  notYours: { size: [2, 1], draw: tag('NOT YOURS') },
  /* The wall. */
  arches: { size: [3, 4], draw: arches },
  hills: { size: [3, 4], draw: hills },
  frond: { size: [3, 4], draw: frond },
  moon: { size: [3, 4], draw: moon },
  snapA: { size: [2, 2], draw: snapshot('#bfe0ee', '#e8d3a2', 0.36) },
  snapB: { size: [2, 2], draw: snapshot('#e7b9a4', '#4f6b52', 0.62) },
  clock: { size: [4, 4], draw: clockFace },
  weave: { size: [2, 2], draw: weave },
  dial: { size: [4, 1], draw: dial },
  ticket: { size: [2, 1], draw: ticket },
  ...SHOP_LABELS,
} as const satisfies Record<string, Spec>;

export type LabelId = keyof typeof SPECS;

/** Rows of units kept at the foot of the sheet for the shelf tickets (`labels.ts`). */
export const TICKET_ROWS = 10;

/** Lays the labels out in rows, the tallest first. */
function packed(specs: Readonly<Record<string, Spec>>): Record<string, Label> {
  const units = SHEET_SIDE / SHEET_UNIT;
  const rows = units - TICKET_ROWS;
  /* Tallest first, so a row wastes little under its short ones. */
  const order = Object.entries(specs).sort((a, b) => b[1].size[1] - a[1].size[1]);
  const out: Record<string, Label> = {};
  let [x, y, tall] = [0, 0, 0];
  for (const [id, spec] of order) {
    if (x + spec.size[0] > units) {
      x = 0;
      y += tall;
      tall = 0;
    }
    if (y + spec.size[1] > rows) throw new Error(`the goods' label sheet is full at ${id}`);
    out[id] = { ...spec, at: [x, y] };
    x += spec.size[0];
    tall = Math.max(tall, spec.size[1]);
  }
  return out;
}

export const ART = packed(SPECS) as Readonly<Record<LabelId, Label>>;
