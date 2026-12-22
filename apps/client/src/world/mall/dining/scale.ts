/**
 * A fitter that builds everything a little larger about one point: the
 * tableware on a restaurant table, so plates, food, cups and bottles read
 * from the doorway across the room (the founder's "drinks plates some drinks
 * in their table"), the way a stylised world sizes its props up for the eye.
 *
 * Positions move away from `(u0, y0, d0)` by `k`, and sizes grow by `k`.
 * Marks and gallery models pass through unchanged.
 */

import type { Fitter } from '../fitKit.ts';

/**
 * A fitter that lays everything `rise` times as high and as tall, and as wide
 * and as deep as it was: a chair or a table brought down to the raccoon's cut
 * (`MALL_CUT`), with its seat mark.
 */
export function loweredFitter(f: Fitter, rise: number): Fitter {
  return {
    ...f,
    put: (key, u, y, d, su, sy, sd, colour) => {
      f.put(key, u, y * rise, d, su, sy * rise, sd, colour);
    },
    soft: (key, u, y, d, su, sy, sd, radius, colour) => {
      f.soft(key, u, y * rise, d, su, sy * rise, sd, radius * rise, colour);
    },
    print: (u, y, d, width, height, du, dd, rect, lit) => {
      f.print(u, y * rise, d, width, height * rise, du, dd, rect, lit);
    },
    mark: (spot) => {
      f.mark(spot.seatY === undefined ? spot : { ...spot, seatY: spot.seatY * rise });
    },
    cyl: (key, u, y, d, radius, height, colour, top, segments) => {
      f.cyl(key, u, y * rise, d, radius, height * rise, colour, top, segments);
    },
    ball: (key, u, y, d, radius, squash, colour) => {
      f.ball(key, u, y * rise, d, radius, squash, colour);
    },
    card: (key, u, y, d, width, height, du, dd, colour) => {
      f.card(key, u, y * rise, d, width, height * rise, du, dd, colour);
    },
    flat: (key, u, y, d, su, sd, colour) => {
      f.flat(key, u, y * rise, d, su, sd, colour);
    },
    hoop: (key, u, y, d, radius, tube, colour) => {
      f.hoop(key, u, y * rise, d, radius, tube, colour);
    },
  };
}

export function scaledFitter(f: Fitter, k: number, u0: number, y0: number, d0: number): Fitter {
  const u = (v: number): number => u0 + (v - u0) * k;
  const y = (v: number): number => y0 + (v - y0) * k;
  const d = (v: number): number => d0 + (v - d0) * k;
  return {
    w: f.w,
    depth: f.depth,
    floor: f.floor,
    put: (key, pu, py, pd, su, sy, sd, colour) =>
      f.put(key, u(pu), y(py), d(pd), su * k, sy * k, sd * k, colour),
    soft: (key, pu, py, pd, su, sy, sd, radius, colour) =>
      f.soft(key, u(pu), y(py), d(pd), su * k, sy * k, sd * k, radius * k, colour),
    print: (pu, py, pd, width, height, du, dd, rect, lit) =>
      f.print(u(pu), y(py), d(pd), width * k, height * k, du, dd, rect, lit),
    tone: (index) => f.tone(index),
    mark: (spot) => f.mark(spot),
    model: (piece) => f.model(piece),
    cyl: (key, pu, py, pd, radius, height, colour, top, segments) =>
      f.cyl(
        key,
        u(pu),
        y(py),
        d(pd),
        radius * k,
        height * k,
        colour,
        top === undefined ? undefined : top * k,
        segments,
      ),
    ball: (key, pu, py, pd, radius, squash, colour) =>
      f.ball(key, u(pu), y(py), d(pd), radius * k, squash, colour),
    card: (key, pu, py, pd, width, height, du, dd, colour) =>
      f.card(key, u(pu), y(py), d(pd), width * k, height * k, du, dd, colour),
    flat: (key, pu, py, pd, su, sd, colour) =>
      f.flat(key, u(pu), y(py), d(pd), su * k, sd * k, colour),
    hoop: (key, pu, py, pd, radius, tube, colour) =>
      f.hoop(key, u(pu), y(py), d(pd), radius * k, tube * k, colour),
  };
}
