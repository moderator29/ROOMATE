import { describe, expect, it } from 'vitest';
import { buyable } from '../buyables.js';
import { FOOD_PROPS } from './food.js';

/** Triangles a food may be, and what the middle one of them all may be. */
const [MOST, MIDDLE] = [2500, 1200];

describe('food props', () => {
  it.each(Object.keys(FOOD_PROPS))('%s is a thing that can be bought and eaten', (id) => {
    expect(buyable(id)?.consumable, `buyable() knows no food called ${id}`).toBe(true);
  });

  it('gives every food a kind of its own', () => {
    const kinds = Object.values(FOOD_PROPS).map((food) => food.kind);
    expect(new Set(kinds).size).toBe(kinds.length);
  });

  it('keeps to the triangle budget', () => {
    const counts = Object.values(FOOD_PROPS)
      .map((food) => food.triangles)
      .sort((a, b) => a - b);
    expect(Math.max(...counts)).toBeLessThanOrEqual(MOST);
    expect(counts[Math.floor(counts.length / 2)]).toBeLessThanOrEqual(MIDDLE);
  });
});
