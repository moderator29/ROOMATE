import { describe, expect, it } from 'vitest';
import { STICK_HOLD } from '@roomate/content';
import { HeldThumb } from './heldThumb.ts';
import { StickMachine } from './stick.ts';

const DEG = Math.PI / 180;
const wrap = (degrees: number): number => ((((degrees + 180) % 360) + 360) % 360) - 180;
const DIRECTIONS = [0, 45, 90, 135, 180, 225, 270, 315] as const;
/** How the picture turns while he holds: by so many degrees and no more, or after him to look over his shoulder. */
const TURNS = [90, -90, 180, 'after him'] as const;
/** The lens at its quickest, degrees a second. */
const LENS_TURNS = 270;

type Tremble = (step: number) => readonly [number, number];

/** Trembles of every pace a hand has, a second being thirty steps. */
const TREMBLES: readonly Tremble[] = Array.from({ length: 24 }, (_, k) => {
  const paceX = 0.12 + 0.5 * ((k * 0.618) % 1);
  const paceY = 0.12 + 0.5 * ((k * 0.377) % 1);
  return (step) => [Math.sin(step * paceX + k * 1.7), Math.sin(step * paceY + k * 2.9)];
});

/** A thumb on the glass, 44 pixels out, and the line it gives him. */
class Hand {
  readonly #stick = new StickMachine();
  readonly #thumb = new HeldThumb();
  yaw = 0;

  constructor(
    readonly tremble: Tremble,
    readonly px: number,
    readonly fps: number,
  ) {
    this.#stick.press({ id: 1, x: 100, y: 100, kind: 'touch', primary: true });
  }

  /** Where he goes in the world, in degrees, for a thumb put at `at` in frame `frame`. */
  line(at: number, frame: number): number {
    const [dx, dy] = this.tremble((frame * 30) / this.fps);
    this.#stick.move(
      1,
      100 + Math.sin(at * DEG) * 44 + dx * this.px,
      100 + Math.cos(at * DEG) * 44 + dy * this.px,
    );
    const { x, z } = this.#stick.vector;
    return Math.atan2(x, z) / DEG + this.#thumb.basisFor(x, z, this.yaw, 0, 1 / this.fps);
  }

  /** The picture a frame further round towards `to`. */
  turn(to: number, by = LENS_TURNS): void {
    const left = to - this.yaw;
    this.yaw += Math.sign(left) * Math.min(Math.abs(left), by / this.fps);
  }
}

/** The furthest the line of any two seconds of an eight second hold is, on average, from the way he was sent. */
function ledOff(at: number, hand: Hand, turn: (typeof TURNS)[number]): number {
  const offs: number[] = [];
  for (let frame = 0; frame < 8 * hand.fps; frame += 1) {
    const line = hand.line(at, frame);
    offs.push(wrap(line - at));
    hand.turn(turn === 'after him' ? hand.yaw + wrap(line + 180 - hand.yaw) : turn);
  }
  const two = 2 * hand.fps;
  let worst = 0;
  for (let end = two; end <= offs.length; end += 5) {
    const mean = offs.slice(end - two, end).reduce((sum, off) => sum + off, 0) / two;
    worst = Math.max(worst, Math.abs(mean));
  }
  return worst;
}

describe('a thumb that rests on the glass while the picture turns', () => {
  it.each(DIRECTIONS)('at %d degrees, still, keeps his line exactly', (at) => {
    for (const turn of TURNS)
      expect(ledOff(at, new Hand(() => [0, 0], 0, 30), turn), String(turn)).toBeCloseTo(0, 6);
  });

  it.each(DIRECTIONS)('at %d degrees, trembling, is never led off it', (at) => {
    for (const px of [4, 6])
      for (const [k, tremble] of TREMBLES.entries())
        for (const turn of TURNS) {
          const where = `${String(px)} px, tremble ${String(k)}, turned ${String(turn)}`;
          for (const fps of [30, 60])
            expect(ledOff(at, new Hand(tremble, px, fps), turn), where).toBeLessThan(10);
        }
  });
});

describe('a thumb that moves', () => {
  /*
   * From the hall of 3B into the corridor, start -0.15, as the browser gave
   * it: where the thumb pushed and the bearing the picture was taken from.
   * The picture turned with him in the door, so the new way asked for next to
   * no swing on the glass, and he walked on into the bedroom opposite.
   */
  const PUSHED = [
    -92, -92, -92, -92, -92, -93, -93, -99, -107, -86, -87, -88, -89, -90, -90, -90, -82, -71, -60,
    -62, -54, -42,
  ];
  const SEEN_FROM = [
    111, 116, 122, 129, 138, 147, 156, 165, 174, 182, 188, 193, 197, 200, 202, 202, 202, 203, 203,
    203, 203, 205,
  ];

  it('is read again once it is clear of where it rested, before it has swung as far as a new way', () => {
    const thumb = new HeldThumb();
    const bases = PUSHED.map((points, i) =>
      thumb.basisFor(Math.sin(points * DEG), Math.cos(points * DEG), SEEN_FROM[i] ?? 0, 0, 1 / 30),
    );
    const again = bases.findIndex((basis) => basis !== bases[0]);
    /* Resting through the door it is kept, as any resting thumb is. */
    expect(again).toBeGreaterThan(16);
    expect(again).toBeLessThanOrEqual(18);
    expect(Math.abs((PUSHED[again] ?? 0) - (PUSHED[0] ?? 0))).toBeLessThan(STICK_HOLD.anew);
    expect(bases[again]).toBe(SEEN_FROM[again]);
  });

  it.each(DIRECTIONS)('at %d degrees goes where it points on the picture, trembling too', (at) => {
    for (const tremble of TREMBLES)
      for (const by of [30, -30]) {
        const hand = new Hand(tremble, 4, 30);
        let frame = 0;
        for (; frame < 60; frame += 1) {
          hand.line(at, frame);
          hand.turn(40);
        }
        let sum = 0;
        for (; frame < 120; frame += 1) {
          const line = hand.line(at + by, frame);
          if (frame >= 75) sum += wrap(line - hand.yaw - at - by);
        }
        expect(Math.abs(sum / 45), `moved by ${String(by)}`).toBeLessThan(10);
      }
  });

  it('is read in full at once after a clear swing, and at a new press', () => {
    const thumb = new HeldThumb();
    expect(thumb.basisFor(0, -1, 10, 0, 1 / 30)).toBe(10);
    expect(thumb.basisFor(0, -1, 60, 0, 1 / 30)).toBe(10);
    expect(thumb.basisFor(1, 0, 60, 0, 1 / 30)).toBe(60);
    thumb.release();
    expect(thumb.basisFor(1, 0, 90, 0, 1 / 30)).toBe(90);
  });

  it('follows a turn of his own hand degree for degree', () => {
    const thumb = new HeldThumb();
    thumb.basisFor(0, -1, 0, 5, 1 / 30);
    expect(thumb.basisFor(0, -1, 30, 35, 1 / 30)).toBeCloseTo(30, 6);
  });
});
