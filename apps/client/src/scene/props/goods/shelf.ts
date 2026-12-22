/**
 * The goods that stand on a bay of shop shelving (`goodsShelving.ts`).
 *
 * There is a ticket on the edge under every product. The stock is laid out from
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
import { RAIL, shelvingParts } from '../goodsShelving.ts';
import { dice, flat, PROUD } from './form.ts';
import { goodsPieces } from './index.ts';
import { ticketed } from './labels.ts';

const made = (
  geometry: BufferGeometry,
  colour: string,
  surface: Part['surface'] = 'solid',
  at: Vec3 = [0, 0, 0],
): Part => ({ shape: { form: 'made', geometry }, colour, surface, at });

/** How far round a thing is that somebody put back the wrong way, in radians. */
const PUT_BACK = Math.PI + 0.3;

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

/** One thing on a shelf, or the ticket under all of its kind. */
export interface OnShelf {
  readonly item: GoodsStocked;
  /** The middle of its foot, in the bay's own metres. */
  readonly at: Vec3;
  /** Which facing it is, and which row: 0 is the front. */
  readonly facing: number;
  readonly row: number;
  readonly last: boolean;
}

/**
 * Where everything on a bay stands, shelf by shelf from the bottom. A shelf
 * given more than fits, or a thing taller than the room under the next
 * board, is an error by name.
 */
export function layShelves(shelves: readonly (readonly GoodsStocked[])[]): OnShelf[] {
  const { width, depth, decks, side, back, gap, rowGap, facingUnder } = GOODS_BAY;
  const usable = width - side * 2 - gap * 2;
  const laid: OnShelf[] = [];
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
      const front = depth / 2 - 0.035;
      const rows = Math.max(
        1,
        Math.min(2, Math.floor((depth - back - 0.05 + rowGap) / (one.deep + rowGap))),
      );
      for (let facing = 0; facing < one.facings; facing += 1) {
        const cx = x + one.wide / 2 + facing * (one.wide + gap * 0.5);
        for (let r = 0; r < rows; r += 1) {
          laid.push({
            item: one.item,
            at: [cx, deck, front - one.deep / 2 - r * (one.deep + rowGap)],
            facing,
            row: r,
            last: facing === one.facings - 1,
          });
        }
      }
      x += one.wide * one.facings + gap * 0.5 * (one.facings - 1) + between;
    }
  });
  return laid;
}

/**
 * The goods on one bay, and the tickets under them. `near` says which rows
 * are built in full: the front one for a raccoon standing at the bay, all for
 * a lens at arm's length, none for a bay across the shop.
 */
export function stockParts(
  shelves: readonly (readonly GoodsStocked[])[],
  near: 'all' | 'front' | 'none' = 'front',
): Part[] {
  const roll = dice(97);
  const parts: Part[] = [];
  let from = 0;
  for (const { item, at, facing, row, last } of layShelves(shelves)) {
    const wrong = item.putBack === true && row === 0 && last;
    const yaw = (item.turn ?? 0) + (wrong ? PUT_BACK : 0) + (roll() - 0.5) * 2 * GOODS_BAY.jitter;
    const fine = near === 'all' || (near === 'front' && row === 0);
    for (const { surface, colour, shape } of goodsPieces(item.id, fine, facing + row)) {
      parts.push({
        shape: { form: 'made', geometry: shape },
        colour,
        surface,
        at,
        turn: [0, yaw, 0],
      });
    }
    if (row > 0) continue;
    if (facing === 0) from = at[0];
    if (!last) continue;
    /* One ticket under the middle of all its facings. */
    const ticket = ticketed(item.id, flat(0.084, 0.042, [0, 0, 0.0021 + PROUD]).rotateX(RAIL.lean));
    parts.push(
      made(ticket, T.white, 'goods-print', [
        (from + at[0]) / 2,
        at[1] - RAIL.drop,
        GOODS_BAY.depth / 2 + RAIL.out,
      ]),
    );
  }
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
        [...shelvingParts(), ...stockParts(GOODS_BAYS[name], near)],
        composeMatrix(at, [0, turn, 0]),
      ),
    ),
  );
