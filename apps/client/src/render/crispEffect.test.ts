import { expect, it } from 'vitest';
import { crispness } from './crispEffect.ts';

it('leaves a picture as sharp as its screen alone, and helps one that is not', () => {
  expect(crispness(2, 3)).toBe(0);
  expect(crispness(1, 1)).toBe(0);
  expect(crispness(1.5, 1.5)).toBe(0);
  expect(crispness(1.5, 3)).toBeGreaterThan(0);
  expect(crispness(1, 3)).toBeGreaterThanOrEqual(crispness(1.5, 3));
});
