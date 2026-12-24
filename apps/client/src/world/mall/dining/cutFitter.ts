/**
 * A fitter that brings what is built through it down to a raccoon's height
 * (`content/furniture/cutHeight.ts`), so every restaurant keeps its own
 * chairs, tables and counters as they are drawn and one rule sizes them all.
 * Only heights change, and a seat's mark comes down with the seat.
 */

import { cutHeight, cutSpan, type HeightCut } from '@roomate/content';
import type { Fitter } from '../fitKit.ts';

/** A rounded edge is never more than this of what it rounds. */
const MOST_ROUND = 0.45;

export function cutFitter(f: Fitter, cut: HeightCut): Fitter {
  const span = (middle: number, tall: number): ReturnType<typeof cutSpan> =>
    cutSpan(middle - tall / 2, middle + tall / 2, cut);
  return {
    w: f.w,
    depth: f.depth,
    floor: f.floor,
    put: (key, u, y, d, su, sy, sd, colour) => {
      const { middle, tall } = span(y, sy);
      f.put(key, u, middle, d, su, tall, sd, colour);
    },
    soft: (key, u, y, d, su, sy, sd, radius, colour) => {
      const { middle, tall } = span(y, sy);
      f.soft(key, u, middle, d, su, tall, sd, Math.min(radius, tall * MOST_ROUND), colour);
    },
    print: (u, y, d, width, height, du, dd, rect, lit) => {
      const { middle, tall } = span(y, height);
      f.print(u, middle, d, width, tall, du, dd, rect, lit);
    },
    tone: (index) => f.tone(index),
    mark: (spot) =>
      f.mark(spot.seatY === undefined ? spot : { ...spot, seatY: cutHeight(spot.seatY, cut) }),
    model: (piece) => f.model(piece),
    cyl: (key, u, y, d, radius, height, colour, top, segments) => {
      const { middle, tall } = cutSpan(y, y + height, cut);
      f.cyl(key, u, middle - tall / 2, d, radius, tall, colour, top, segments);
    },
    ball: (key, u, y, d, radius, squash = 1, colour) => {
      const { middle, tall } = span(y, radius * squash * 2);
      f.ball(key, u, middle, d, radius, tall / (radius * 2), colour);
    },
    card: (key, u, y, d, width, height, du, dd, colour) => {
      const { middle, tall } = span(y, height);
      f.card(key, u, middle, d, width, tall, du, dd, colour);
    },
    flat: (key, u, y, d, su, sd, colour) => f.flat(key, u, cutHeight(y, cut), d, su, sd, colour),
    hoop: (key, u, y, d, radius, tube, colour) =>
      f.hoop(key, u, cutHeight(y, cut), d, radius, tube, colour),
  };
}
