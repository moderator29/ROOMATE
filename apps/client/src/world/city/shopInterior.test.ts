import { describe, expect, it } from 'vitest';
import { shopInterior, type Rgb } from './shopInterior.ts';

const WIDE = 2.16;
const TALL = 3.3;
const light = (c: Rgb): number => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;

/** Every pixel of a bay, at a coarse step. */
function bay(index: number): Rgb[] {
  const out: Rgb[] = [];
  for (let v = 0.01; v < 1; v += 0.02) {
    for (let u = 0.01; u < 1; u += 0.02) out.push(shopInterior(index, u, v, WIDE, TALL));
  }
  return out;
}

describe('a shop seen through its glass', () => {
  it('is lit at the back: the back wall outshines the floor by the glass', () => {
    const brightest = (index: number, v: number): number =>
      Math.max(
        ...Array.from({ length: 50 }, (_, i) => light(shopInterior(index, i / 50, v, WIDE, TALL))),
      );
    for (let index = 0; index < 8; index += 1) {
      expect(brightest(index, 0.45)).toBeGreaterThan(brightest(index, 0.02) * 1.6);
    }
  });

  it('has a lamp in the ceiling', () => {
    const lamps = bay(0).filter((c) => c[0] === 255 && c[1] === 248);
    expect(lamps.length).toBeGreaterThan(0);
  });

  it('has shoppers in some bays and not in others', () => {
    const fur = (c: Rgb): boolean => c[0] < 110 && Math.abs(c[0] - c[2]) < 14 && c[0] > 80;
    const peopled = Array.from({ length: 12 }, (_, index) => bay(index).some(fur));
    expect(peopled.some(Boolean)).toBe(true);
    expect(peopled.every(Boolean)).toBe(false);
  });

  it('paints the same shop every time', () => {
    expect(bay(5)).toEqual(bay(5));
  });

  it('never leaves the colour range', () => {
    for (const c of bay(3)) {
      for (const channel of c) {
        expect(channel).toBeGreaterThanOrEqual(0);
        expect(channel).toBeLessThanOrEqual(255.5);
      }
    }
  });
});
