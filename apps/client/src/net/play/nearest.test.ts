import { describe, expect, it } from 'vitest';
import { nearestWithin } from './nearest.ts';

describe('nearestWithin', () => {
  it('picks the closest raccoon inside the reach', () => {
    const others = [
      { id: 'far', x: 10, z: 0 },
      { id: 'near', x: 1, z: 1 },
      { id: 'nearer', x: 0.5, z: 0 },
    ];
    expect(nearestWithin({ x: 0, z: 0 }, others, 3)).toBe('nearer');
  });

  it('finds nobody when everyone is out of reach', () => {
    expect(nearestWithin({ x: 0, z: 0 }, [{ id: 'far', x: 4, z: 0 }], 3)).toBeNull();
  });
});
