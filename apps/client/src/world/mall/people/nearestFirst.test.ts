import { describe, expect, it } from 'vitest';
import { nearestFirst } from './nearestFirst.ts';

describe('nearestFirst', () => {
  it('puts the people round the eye first, and counts another floor as far', () => {
    const people = [
      { id: 'far', x: 30, z: 0, floorY: 0 },
      { id: 'above', x: 1, z: 0, floorY: 11 },
      { id: 'near', x: 2, z: 1, floorY: 0 },
    ];
    const order = nearestFirst(people, { x: 0, z: 0, floorY: 0 }).map((p) => p.id);
    expect(order).toEqual(['near', 'far', 'above']);
  });
});
