import { describe, expect, it } from 'vitest';
import { batchOfTileKey, tiledGroups, tileKey } from './tiles.ts';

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

describe('tiledGroups', () => {
  const at = (x: number) => ({ x, z: 0 });
  const batches = new Map([
    ['roof', [at(5), at(500)]],
    ['chunk', [at(5), at(6), at(500)]],
  ]);

  it('cuts a heavy batch by tile and leaves a light one whole', () => {
    const groups = tiledGroups(batches, 90, (batch) => (batch === 'chunk' ? 44 : 8), 100);
    expect([...groups].map(([key, list]) => [key, list.length])).toEqual([
      ['roof', 2],
      ['chunk@0,0', 2],
      ['chunk@5,0', 1],
    ]);
    expect(batchOfTileKey('roof')).toBe('roof');
  });
});
