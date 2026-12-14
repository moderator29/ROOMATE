import { describe, expect, it } from 'vitest';
import { batchOfTileKey, tileKey } from './tiles.ts';

describe('culling tiles', () => {
  it('puts two copies in one tile together and a copy across the line apart', () => {
    expect(tileKey('chunk', 5, 5, 60)).toBe(tileKey('chunk', 55, 59, 60));
    expect(tileKey('chunk', 59, 0, 60)).not.toBe(tileKey('chunk', 61, 0, 60));
    expect(tileKey('chunk', -1, 0, 60)).not.toBe(tileKey('chunk', 1, 0, 60));
  });

  it('keeps the batch readable, so the material and shape are the same as before', () => {
    expect(batchOfTileKey(tileKey('glow', -130, 80, 60))).toBe('glow');
    expect(batchOfTileKey('box')).toBe('box');
  });
});
