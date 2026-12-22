import { describe, expect, it } from 'vitest';
import { KERB, STREET_KIT } from '@roomate/content';
import { streetHeight } from '@roomate/world';
import { MARKET_ROW_LAYOUT } from '../marketRowLayout.ts';
import { districtRoads } from '../road/districtRoads.ts';
import { bodyY, easedGround } from './standing.ts';

describe('where the crowd stands', () => {
  it('puts soles on the paving, not in it, and leaves the road at nought', () => {
    const height = streetHeight(districtRoads(MARKET_ROW_LAYOUT), MARKET_ROW_LAYOUT);
    const standing = { seatY: null };
    /* The grocer's pavement, Fairlight Square, and the crown of the road between. */
    const square = MARKET_ROW_LAYOUT.square;
    expect(bodyY(standing, height(-8, 2.6), 0.4)).toBeCloseTo(KERB.height);
    if (square !== null) {
      const top = height(square.x + square.width / 2, square.z + square.depth / 2);
      expect(bodyY(standing, top, 0.4)).toBeCloseTo(KERB.height);
    }
    expect(bodyY(standing, height(0, 0), 0.4)).toBe(0);
  });

  it('sits hips on the seat, and never lets a low seat sink the feet', () => {
    const seatY = KERB.height + STREET_KIT.bench.seatY;
    expect(bodyY({ seatY }, KERB.height, 0.4) + 0.4).toBeCloseTo(seatY);
    expect(bodyY({ seatY: 0.3 }, KERB.height, 0.4)).toBe(KERB.height);
    /* Upstairs, where a place has storeys. */
    expect(bodyY({ seatY: 0.45, floorY: 3 }, 3, 0.4)).toBeCloseTo(3.05);
  });

  it('steps up a kerb in a moment, not in a frame', () => {
    expect(easedGround(undefined, 0.14, 0.016)).toBe(0.14);
    const first = easedGround(0, 0.14, 1 / 30);
    expect(first).toBeGreaterThan(0.02);
    expect(first).toBeLessThan(0.1);
    let y = 0;
    for (let i = 0; i < 12; i += 1) y = easedGround(y, 0.14, 1 / 30);
    expect(y).toBeGreaterThan(0.135);
  });
});
