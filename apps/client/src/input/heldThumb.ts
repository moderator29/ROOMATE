/**
 * Which way in the world a held thumb means, while the camera comes round.
 *
 * The camera turns while the raccoon walks. A stick read against it every
 * frame walked a direction that turned with it, which turned the raccoon,
 * which turned the camera: held straight down the screen, he spun on the spot.
 * So the bearing the picture had is taken when a direction is first held, and
 * kept: a thumb that rests keeps his line however far the picture comes round.
 *
 * It is taken again when the player clearly points somewhere new. That is a
 * swing of `anew`, or, sooner, a push clear of where the thumb has rested. The
 * second is for a corner: in a door the picture turns under the thumb, so a
 * new way asks for hardly any swing on the glass, and until the hand had
 * pushed as far as `anew` he walked on, into the bedroom across the corridor.
 *
 * A trembling thumb must never have a new reading: each one lets in what the
 * camera has done, and they add up until he curls. A tremble swings about
 * where the thumb rests, so the push is measured from there, never from the
 * frame before. And it is so many pixels on the glass whatever the push, so
 * near the stick's middle it is a far wider angle than at the rim: a swing
 * has to be wide in both.
 *
 * A turn the player makes with his own hand is the exception: he is looking
 * at the screen as he drags it, and "up" has to stay up the screen. The
 * bearing follows his drag degree for degree.
 */

import { STICK_HOLD } from '@roomate/content';

const DEG = Math.PI / 180;
const wrap = (degrees: number): number => ((((degrees + 180) % 360) + 360) % 360) - 180;

/** How far a thumb `outPx` from the middle moves on the glass when it goes `off` degrees round. */
const onGlass = (off: number, outPx: number): number =>
  outPx * Math.sin(Math.min(Math.abs(off), 90) * DEG);

/** Whether a push gone `off` degrees round is that far on the glass too. */
const past = (off: number, by: { degrees: number; px: number }, outPx: number): boolean =>
  Math.abs(off) > by.degrees && onGlass(off, outPx) > by.px;

export class HeldThumb {
  /** The bearing it is read against, in degrees; null with nothing held. */
  #basis: number | null = null;
  /** Where it pointed at that reading, where it points, and where it has rested since. */
  #read = 0;
  #points = 0;
  #rest = 0;
  /** How long ago that reading was, and how long the thumb has been clear of its rest: seconds. */
  #age = 0;
  #clear = 0;
  #turn = 0;

  release(): void {
    this.#basis = null;
  }

  /**
   * The bearing to read a push of (`x`, `z`) against, the thumb `outPx` from
   * the stick's middle: the picture is taken from `yaw`, `seconds` after the last.
   */
  basisFor(
    x: number,
    z: number,
    yaw: number,
    handTurn: number,
    seconds: number,
    outPx: number,
  ): number {
    const points = Math.atan2(x, z) / DEG;
    if (this.#basis === null) {
      this.#turn = handTurn;
      return this.#take(points, yaw);
    }
    /* Unwound, so that a thumb straight down the glass has no seam under it. */
    this.#points += wrap(points - this.#points);
    this.#age += seconds;
    const dragged = handTurn - this.#turn;
    this.#turn = handTurn;

    const off = this.#points - this.#rest;
    (window as any).__held = { points: Math.round(this.#points), rest: Math.round(this.#rest), read: Math.round(this.#read), off: Math.round(off), out: Math.round(outPx), age: +this.#age.toFixed(2), clear: +this.#clear.toFixed(3), basis: Math.round(this.#basis), yaw: Math.round(yaw) };
    const { anew, young, clearYoung, clear, stays, rests } = STICK_HOLD;
    this.#clear = past(off, this.#age < young ? clearYoung : clear, outPx)
      ? this.#clear + seconds
      : 0;
    if (past(this.#points - this.#read, anew, outPx) || this.#clear > stays)
      return this.#take(this.#points, yaw);
    /* The mean of where it has been since the reading, over `rests` at most. */
    this.#rest += (off * seconds) / Math.max(seconds, Math.min(this.#age, rests));
    this.#basis += dragged;
    return this.#basis;
  }

  #take(points: number, yaw: number): number {
    this.#basis = yaw;
    this.#read = points;
    this.#points = points;
    this.#rest = points;
    this.#age = 0;
    this.#clear = 0;
    return yaw;
  }
}
