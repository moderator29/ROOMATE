/**
 * A bay of shop shelving and the goods that stand on it.
 *
 * The bay is oak round a warm dark back, with white shelves and a ticket on
 * the edge under every product. The stock is laid out from
 * the goods' own measured sizes: small things are given a second facing and
 * a row behind, each in another of its colours, so a shelf reads as full.
 * Everything comes back as parts, to be painted and merged with the rest of
 * the room: a whole bay is one draw call a surface, however much is on it.
 */

import type { BufferGeometry } from 'three';
import {
  GOODS_BAY,
  GOODS_BAYS,
  GOODS_PROPS,
  GOODS_TONE as T,
  type GoodsBayName,
  type GoodsStocked,
} from '@roomate/content';
import {
  composeMatrix,
  type PaintedMesh,
  paintParts,
  type Part,
  placeParts,
  type Vec3,
} from '../shapes.tsx';
import { block, dice, flat, PROUD } from './form.ts';
import { goodsPieces } from './index.ts';
import { ticketed } from './labels.ts';

const made = (
  geometry: BufferGeometry,
  colour: string,
  surface: Part['surface'] = 'solid',
  at: Vec3 = [0, 0, 0],
): Part => ({ shape: { form: 'made', geometry }, colour, surface, at });

/** The fixture alone: sides, back, shelves, plinth and header. */
export function bayParts(fine = true): Part[] {
  const { width: w, depth: d, height: h, decks, board, side, back } = GOODS_BAY;
  const parts: Part[] = [
    made(block([side, h, d], 0.006, [-w / 2 + side / 2, h / 2, 0], fine), T.oak),
    made(block([side, h, d], 0.006, [w / 2 - side / 2, h / 2, 0], fine), T.oak),
    made(
      block([w - side * 2, h - 0.06, back], 0.002, [0, h / 2 + 0.03, -d / 2 + back / 2], false),
      T.taupe,
    ),
    made(block([w - side * 2, 0.094, d - 0.06], 0.004, [0, 0.047, -0.02], false), T.charcoal),
    made(block([w, 0.05, d + 0.012], 0.008, [0, h + 0.025, 0.006], fine), T.oak),
    made(
      block([w - 0.12, 0.006, 0.004], 0.001, [0, h + 0.025, d / 2 + 0.0125], false),
      T.brass,
      'gloss',
    ),
  ];
  for (const deck of decks) {
    parts.push(
      made(
        block([w - side * 2, board, d - back], 0.006, [0, deck - board / 2, back / 2], fine),
        T.white,
      ),
      /* The ticket rail: a dark strip the tickets sit on, leaning back a little. */
      made(
        block([w - side * 2, 0.046, 0.004], 0.001, [0, 0, 0], false).rotateX(-0.2),
        T.stone,
        'solid',
        [0, deck - 0.02, d / 2 + 0.002],
      ),
    );
  }
  return parts;
}

interface Placed {
  readonly item: GoodsStocked;
  readonly wide: number;
  readonly deep: number;
  facings: number;
}

/** What `turn` does to the room a thing takes up on the shelf. */
function roomOf({ id, turn = 0 }: GoodsStocked): readonly [number, number] {
  const { width, depth } = GOODS_PROPS[id];
  const [c, s] = [Math.abs(Math.cos(turn)), Math.abs(Math.sin(turn))];
  return [width * c + depth * s, width * s + depth * c];
}

/**
 * The goods on one bay, shelf by shelf from the bottom, and the tickets
 * under them. `near` says which rows are built in full: the front one for a
 * raccoon standing at the bay, all for a lens at arm's length, none for a
 * bay across the shop. A shelf given more than fits, or a thing taller than the
 * room under the next board, is an error by name.
 */
export function stockParts(
  shelves: readonly (readonly GoodsStocked[])[],
  near: 'all' | 'front' | 'none' = 'front',
): Part[] {
  const { width, depth, decks, side, back, gap, rowGap, facingUnder, jitter } = GOODS_BAY;
  const usable = width - side * 2 - gap * 2;
  const roll = dice(97);
  const parts: Part[] = [];
  shelves.forEach((shelf, level) => {
    const deck = decks[level];
    if (deck === undefined) return;
    const over = decks[level + 1];
    const clear = (over === undefined ? GOODS_BAY.height : over - GOODS_BAY.board) - deck;
    for (const { id } of shelf) {
      if (GOODS_PROPS[id].height > clear)
        throw new Error(`${id} is too tall for shelf ${String(level)}`);
    }
    const row: Placed[] = shelf.map((item) => {
      const [wide, deep] = roomOf(item);
      return { item, wide, deep, facings: 1 };
    });
    const taken = (): number =>
      row.reduce((sum, one) => sum + one.wide * one.facings + gap * (one.facings - 1) * 0.5, 0) +
      gap * (row.length - 1);
    /* Spare width goes to second and third facings of the smallest things. */
    for (let pass = 0; pass < 2; pass += 1) {
      for (const one of [...row].sort((a, b) => a.wide - b.wide)) {
        if (one.wide > facingUnder) continue;
        if (taken() + one.wide + gap * 0.5 <= usable) one.facings += 1;
      }
    }
    if (taken() > usable) {
      throw new Error(
        `shelf ${String(level)} is ${String(Math.ceil((taken() - usable) * 1000))} mm too full`,
      );
    }
    const spare = usable - taken();
    const between = gap + spare / Math.max(1, row.length);
    let x = -usable / 2 + spare / Math.max(1, row.length) / 2;
    for (const one of row) {
      const span = one.wide * one.facings + gap * 0.5 * (one.facings - 1);
      const front = depth / 2 - 0.035;
      const rows = Math.max(
        1,
        Math.min(2, Math.floor((depth - back - 0.05 + rowGap) / (one.deep + rowGap))),
      );
      for (let f = 0; f < one.facings; f += 1) {
        const cx = x + one.wide / 2 + f * (one.wide + gap * 0.5);
        for (let r = 0; r < rows; r += 1) {
          const cz = front - one.deep / 2 - r * (one.deep + rowGap);
          const yaw = (one.item.turn ?? 0) + (roll() - 0.5) * 2 * jitter;
          const fine = near === 'all' || (near === 'front' && r === 0);
          for (const { surface, colour, shape } of goodsPieces(one.item.id, fine, f + r)) {
            parts.push({
              shape: { form: 'made', geometry: shape },
              colour,
              surface,
              at: [cx, deck, cz],
              turn: [0, yaw, 0],
            });
          }
        }
      }
      const ticket = ticketed(
        one.item.id,
        flat(0.084, 0.042, [0, 0, 0.0021 + PROUD]).rotateX(-0.2),
      );
      parts.push(
        made(ticket, T.white, 'goods-print', [x + span / 2, deck - 0.02, depth / 2 + 0.002]),
      );
      x += span + between;
    }
  });
  return parts;
}

/** A stocked bay and where it stands: the middle of its foot, facing +z before it is turned. */
export interface PlacedBay {
  readonly name: GoodsBayName;
  readonly at: Vec3;
  /** Radians about the upright. */
  readonly turn: number;
}

/**
 * A whole shop's bays joined: one mesh a surface, five at most, whether it is
 * one bay or twenty.
 */
export const joinedBays = (bays: readonly PlacedBay[], near: 'front' | 'none'): PaintedMesh[] =>
  paintParts(
    bays.flatMap(({ name, at, turn }) =>
      placeParts(
        [...bayParts(near === 'front'), ...stockParts(GOODS_BAYS[name], near)],
        composeMatrix(at, [0, turn, 0]),
      ),
    ),
  );
