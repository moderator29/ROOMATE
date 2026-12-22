import { describe, expect, it } from 'vitest';
import { DEEP_END_LOT } from '@roomate/content';
import { buildingOnRow } from './marketRowLayout.ts';

describe('the Deep End lot', () => {
  it('is still the one-storey hall facing Fairlight Square', () => {
    const hall = buildingOnRow(DEEP_END_LOT);
    expect(hall, 'the seed moved the lot the Deep End claims').not.toBeNull();
    expect(hall?.archetype).toBe('hall');
    expect(hall?.landmarkId).toBeNull();
    // The square lies south (+z) of the hall: at its door you look back north at it.
    expect(hall?.entrance.facing).toBe(2);
  });
});
