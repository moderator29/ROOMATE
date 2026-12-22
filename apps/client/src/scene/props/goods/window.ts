/**
 * A shop's window: a board under a strip of light, and a few chosen things at
 * different heights (`GOODS_WINDOWS`) on that shop's own stand (`stand.ts`).
 *
 * Made to be poured into the front it stands behind. Seen across a gallery
 * everything but the printed labels is one plain painted surface, so all the
 * windows of a floor together are the labels, the strip lights and whatever
 * the shop fronts already draw.
 */

import {
  GOODS_PROPS,
  GOODS_TONE as T,
  GOODS_WINDOW,
  GOODS_WINDOW_BACK,
  GOODS_WINDOW_STANDS,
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
import { LIT, litBoard } from '../goodsShelving.ts';
import { goodsPieces } from './index.ts';
import { plinthParts, standParts } from './stand.ts';

const { depth, board, gap, margin } = GOODS_WINDOW;

/** What the board fades to at its foot, away from the light. */
const SHADE = T.black;

/** The width a thing takes when it is turned. */
function wide({ id, turn = 0 }: GoodsShown): number {
  const { width: w, depth: d } = GOODS_PROPS[id];
  return w * Math.abs(Math.cos(turn)) + d * Math.abs(Math.sin(turn));
}

/** How wide a side of the window is, plinth and all. */
export const windowWidth = (things: readonly GoodsShown[]): number =>
  things.reduce((sum, one) => sum + wide(one), 0) + gap * (things.length - 1) + margin * 2;

const NONE: ReadonlySet<GoodsShown> = new Set();

/**
 * What a raccoon with his nose to the glass sees in full: the two to four low
 * things nearest it, as far as `GOODS_WINDOW.full` triangles go. The rest are
 * behind them and stay light.
 */
export function atTheGlass(name: GoodsWindowName): ReadonlySet<GoodsShown> {
  const chosen = new Set<GoodsShown>();
  let left: number = GOODS_WINDOW.full.triangles;
  const shown: readonly GoodsShown[] = GOODS_WINDOWS[name].flat();
  for (const one of shown.filter(({ on }) => on <= 0.14)) {
    const cost = GOODS_PROPS[one.id].triangles;
    if (chosen.size === GOODS_WINDOW.full.things || cost > left) continue;
    chosen.add(one);
    left -= cost;
  }
  return chosen;
}

/** One side of the door: its foot at the origin's middle, facing +z. `full` is what is built in full. */
export function windowParts(
  things: readonly GoodsShown[],
  name: GoodsWindowName,
  full: ReadonlySet<GoodsShown> = NONE,
): Part[] {
  const width = windowWidth(things);
  const stand = GOODS_WINDOW_STANDS[name];
  const back = GOODS_WINDOW_BACK[name];
  const { high: plinth } = stand;
  const parts: Part[] = [
    ...plinthParts(stand, width),
    box(T[back], [0, (plinth + board) / 2, -depth / 2 + 0.012], [width, board - plinth, 0.024]),
    litBoard(T[back], SHADE, width, plinth, board, -depth / 2 + 0.025),
    box(T[stand.header], [0, board + 0.02, -depth / 2 + 0.07], [width, 0.04, 0.14]),
    box(LIT, [0, board - 0.006, -depth / 2 + 0.11], [width - 0.06, 0.012, 0.03], {
      surface: 'glow',
    }),
  ];
  let x = -width / 2 + margin;
  for (const one of things) {
    const room = wide(one);
    const { depth: thick } = GOODS_PROPS[one.id];
    /* The low things stand nearest the glass, the high ones behind them. */
    const reach = Math.min(0.1 - one.on * 0.4, depth / 2 - thick / 2 - 0.03);
    const at: Vec3 = [x + room / 2, plinth + one.on, reach];
    x += room + gap;
    const fine = full.has(one);
    if (one.on > 0) {
      const deep = Math.min(depth - 0.06, thick + 0.05);
      parts.push(...standParts(stand, { x: at[0], z: at[2], wide: room + 0.03, deep, up: one.on }));
    } else {
      /* A dark mat under it, so that it stands there: these cast no shadow. */
      const mat = [room + 0.012, 0.003, Math.min(thick + 0.012, depth - 0.08)] as const;
      parts.push(box(T.graphite, [at[0], at[1] + 0.0005, at[2]], mat));
    }
    for (const { surface, colour, shape } of goodsPieces(one.id, fine, one.way ?? 0)) {
      parts.push({
        shape: { form: 'made', geometry: shape },
        colour,
        /* Far off, a shine is a colour: one surface less for every front. */
        surface: fine || surface === 'goods-print' ? surface : 'solid',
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

/** Both sides, placed (`near`: he is at the glass), to pour into the front's own merge (`paintParts`). */
export function placedWindow({ name, at, turn, aside }: PlacedWindow, near = false): PlacedPart[] {
  const front = composeMatrix(at, [0, turn, 0]);
  const full = near ? atTheGlass(name) : NONE;
  return GOODS_WINDOWS[name].flatMap((things, side) =>
    placeParts(
      windowParts(things, name, full),
      front.clone().multiply(composeMatrix([side === 0 ? -aside : aside, 0, 0], [0, 0, 0])),
    ),
  );
}
