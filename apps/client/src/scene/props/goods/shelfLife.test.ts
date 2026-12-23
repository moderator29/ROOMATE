import { describe, expect, it } from 'vitest';
import { GOODS_BAY_LIFE, GOODS_BAYS } from '@roomate/content';
import { flyAt, swingOn } from './shelfLife.ts';

/** The furthest the card goes in `seconds`, with somebody passing or not. */
function widest(draught: number, seconds: number, card = { angle: 0, speed: 0 }): number {
  let most = 0;
  for (let t = 0; t < seconds; t += 1 / 30) {
    swingOn(card, draught, 1 / 30);
    most = Math.max(most, Math.abs(card.angle));
  }
  return most;
}

describe('the hung price card', () => {
  it('hangs still until somebody passes', () => {
    expect(widest(0, 5)).toBe(0);
    expect(widest(1.2, 1)).toBeGreaterThan(0.12);
  });

  it('settles again, and is never thrown by a long frame', () => {
    const card = { angle: 0, speed: 0 };
    widest(2, 3, card);
    widest(0, 8, card);
    expect(card).toEqual({ angle: 0, speed: 0 });
    for (let i = 0; i < 50; i += 1) swingOn(card, 2, 0.5);
    expect(Math.abs(card.angle)).toBeLessThanOrEqual(0.6);
  });
});

describe('the fly', () => {
  it('sits most of the time, and never jumps', () => {
    let sat = 0;
    let before = flyAt(0).at;
    for (let i = 1; i < 3000; i += 1) {
      const { at, sits } = flyAt(i / 60);
      if (sits) sat += 1;
      expect(Math.hypot(at[0] - before[0], at[1] - before[1], at[2] - before[2])).toBeLessThan(0.3);
      before = at;
    }
    expect(sat / 3000).toBeGreaterThan(0.6);
  });
});

it('is on a few bays only, and on something that bay sells', () => {
  const alive = Object.entries(GOODS_BAY_LIFE);
  expect(alive.length).toBeLessThanOrEqual(Object.keys(GOODS_BAYS).length / 2);
  for (const [name, { id }] of alive) {
    const sold: readonly string[] = GOODS_BAYS[name as keyof typeof GOODS_BAYS]
      .flat()
      .map((o) => o.id);
    expect(sold, name).toContain(id);
  }
});
