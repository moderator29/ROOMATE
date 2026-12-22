import { describe, expect, it } from 'vitest';
import { buyable } from '../buyables.js';
import { FOOD_PROPS } from './food.js';

/** Triangles a food may be, and what the middle one of them all may be. */
const [MOST, MIDDLE] = [2500, 1200];

/** Eaten or drunk as they come. The rest need a pan, a plate or a knife. */
const FROM_THE_PAW = [
  'fresh-milk',
  'noodle-bowl',
  'fresh-juice',
  'long-pull-dry',
  'cheese-slice',
  'cold-pizza',
  'ice-cream-tub',
  'chocolate-bar',
  'yoghurt-pot',
  'water-bottle',
  'fizz-can',
];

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

  it.each(Object.entries(FOOD_PROPS))('%s says how it is held', (_, { grip, ...food }) => {
    const { hands, type, opening, second, mouth } = grip;
    expect(hands).toBeDefined();
    expect(type).toBeDefined();
    expect(opening).toBeGreaterThan(0);
    expect(opening).toBeLessThanOrEqual(Math.max(food.width, food.depth) + 0.001);
    expect(second !== undefined).toBe(hands === 2);
    const points = [grip.position, ...(second ? [second.position] : []), ...(mouth ? [mouth] : [])];
    for (const [x, y, z] of points) {
      expect(Math.abs(x)).toBeLessThanOrEqual(food.width / 2 + 0.005);
      expect(Math.abs(z)).toBeLessThanOrEqual(food.depth / 2 + 0.005);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(food.height + 0.005);
    }
  });

  it('has a mouth point for exactly what is eaten from the paw', () => {
    const eaten = Object.entries(FOOD_PROPS).filter(([, { grip }]) => grip.mouth !== undefined);
    expect(eaten.map(([id]) => id).sort()).toEqual([...FROM_THE_PAW].sort());
  });
});
