/**
 * A thing drawn in a person's sizes, brought down to a raccoon's.
 *
 * `cutToSize` does it to a room's pieces, which carry their own heights.
 * What a place builds for itself (a restaurant's chairs, the mall's gallery
 * models) is drawn point by point, so here the same rule is a height for a
 * height: all that is under the seat or the table's top comes down in step,
 * and all that is over it stands on the lower one.
 */

import { REST } from '../interactions.js';

export interface HeightCut {
  /** How high what is sat on, or up to, is drawn, metres over its own floor. */
  readonly from: number;
  /** And how high it goes. */
  readonly to: number;
  /** Of what is above it, how much is left: a chair's back, or everything on a table. */
  readonly keeps: number;
}

/** A seat drawn at `from`, with its back a little less over it. */
export function seatCut(from: number, to: number = REST.seat.cut.cushionM): HeightCut {
  return { from, to, keeps: REST.seat.cut.backKeeps };
}

/** A table, or anything else sat up to, with what is on it left its own size. */
export function topCut(from: number, to: number = REST.cutFor.tableM): HeightCut {
  return { from, to, keeps: 1 };
}

/** Where a point drawn `y` up goes. */
export function cutHeight(y: number, { from, to, keeps }: HeightCut): number {
  return y <= from ? (y * to) / from : to + (y - from) * keeps;
}

/** An upright piece from `bottom` to `top`, cut: its new middle, and how tall it is. */
export function cutSpan(
  bottom: number,
  top: number,
  cut: HeightCut,
): { readonly middle: number; readonly tall: number } {
  const [low, high] = [cutHeight(bottom, cut), cutHeight(top, cut)];
  return { middle: (low + high) / 2, tall: high - low };
}

/**
 * How far in front of a seat's middle somebody is put down on it: far enough
 * that his knees clear its front edge, whatever its depth, and his shins hang
 * before it instead of going through it.
 */
export function kneesOver(depthM: number): number {
  return depthM / 2 - REST.seat.cut.kneeM;
}
