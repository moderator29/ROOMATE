/**
 * A shop's window: a dark plinth and board under a strip of light, and a few
 * chosen things on blocks of different heights (`GOODS_WINDOWS`).
 *
 * Made to be poured into the front it stands behind. Seen across a gallery
 * everything but the printed labels is one plain painted surface, so all the
 * windows of a floor together are the labels, the strip lights and whatever
 * the shop fronts already draw.
 */

import {
  GOODS_PROPS,
  GOODS_TONE as T,
  type GoodsTone,
  GOODS_WINDOW,
  GOODS_WINDOW_BACK,
  GOODS_WINDOWS,
  type GoodsShown,
  type GoodsWindowName,
} from '@roomate/content';
import {
  box,
  composeMatrix,
  type Part,
  type PlacedPart,
  placeParts,
  type Vec3,
} from '../shapes.tsx';
import { LIT } from '../goodsShelving.ts';
import { goodsPieces } from './index.ts';

const { plinth, depth, board, gap, margin } = GOODS_WINDOW;

/** The width a thing takes when it is turned. */
function wide({ id, turn = 0 }: GoodsShown): number {
  const { width: w, depth: d } = GOODS_PROPS[id];
  return w * Math.abs(Math.cos(turn)) + d * Math.abs(Math.sin(turn));
}

/** How wide a side of the window is, plinth and all. */
export const windowWidth = (things: readonly GoodsShown[]): number =>
  things.reduce((sum, one) => sum + wide(one), 0) + gap * (things.length - 1) + margin * 2;

/** One side of the door: its foot at the origin's middle, facing +z. `near` is the full models. */
export function windowParts(things: readonly GoodsShown[], back: GoodsTone, near = false): Part[] {
  const width = windowWidth(things);
  const parts: Part[] = [
    box(T.charcoal, [0, plinth / 2, 0], [width, plinth, depth]),
    box(T[back], [0, (plinth + board) / 2, -depth / 2 + 0.012], [width, board - plinth, 0.024]),
    box(T.oak, [0, board + 0.02, -depth / 2 + 0.07], [width, 0.04, 0.14]),
    box(LIT, [0, board - 0.006, -depth / 2 + 0.11], [width - 0.06, 0.012, 0.03], {
      surface: 'glow',
    }),
  ];
  let x = -width / 2 + margin;
  for (const one of things) {
    const room = wide(one);
    const at: Vec3 = [x + room / 2, plinth + one.on, 0.02];
    x += room + gap;
    if (one.on > 0) {
      const deep = Math.min(depth - 0.06, GOODS_PROPS[one.id].depth + 0.05);
      parts.push(box(T.taupe, [at[0], plinth + one.on / 2, at[2]], [room + 0.03, one.on, deep]));
    }
    for (const { surface, colour, shape } of goodsPieces(one.id, near, 0)) {
      parts.push({
        shape: { form: 'made', geometry: shape },
        colour,
        /* Far off, a shine is a colour: one surface less for every front. */
        surface: near || surface === 'goods-print' ? surface : 'solid',
        at,
        turn: [0, one.turn ?? 0, 0],
      });
    }
  }
  return parts;
}

/** A shop's window where it stands: the middle of the doorway at `at`, the street towards +z before `turn`. */
export interface PlacedWindow {
  readonly name: GoodsWindowName;
  readonly at: Vec3;
  readonly turn: number;
  /** From the middle of the doorway to the middle of each side's glass. */
  readonly aside: number;
}

/** Both sides, placed, to pour into the front's own merge (`paintParts`). */
export function placedWindow({ name, at, turn, aside }: PlacedWindow, near = false): PlacedPart[] {
  const front = composeMatrix(at, [0, turn, 0]);
  return GOODS_WINDOWS[name].flatMap((things, side) =>
    placeParts(
      windowParts(things, GOODS_WINDOW_BACK[name], near),
      front.clone().multiply(composeMatrix([side === 0 ? -aside : aside, 0, 0], [0, 0, 0])),
    ),
  );
}
