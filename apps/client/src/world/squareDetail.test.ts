import { describe, expect, it } from 'vitest';
import { furnitureModelFor, ROW_ARRIVAL, squareObjects } from '@roomate/content';
import { MARKET_ROW_LAYOUT } from './marketRowLayout.ts';
import { squareDetail } from './SquareView.tsx';

describe('Fairlight Square from a distance', () => {
  const { square } = MARKET_ROW_LAYOUT;
  if (square === null) throw new Error('the Row has lost its square');
  const centre = { x: square.x + square.width / 2, z: square.z + square.depth / 2 };

  it('is seen plain from outside Number 14 and full by anybody standing on it', () => {
    const off = Math.hypot(ROW_ARRIVAL.x - centre.x, ROW_ARRIVAL.z - centre.z);
    expect(squareDetail(off)).toBe('far');
    expect(squareDetail(50)).toBe('plain');
    expect(squareDetail(Math.hypot(square.width, square.depth) / 2)).toBe('full');
    expect(squareDetail(100)).toBe('none');
  });

  it('has models worth leaving out', () => {
    expect(
      squareObjects(square).filter((o) => furnitureModelFor(o) !== undefined).length,
    ).toBeGreaterThan(5);
  });
});
