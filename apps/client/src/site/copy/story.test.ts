import { ECONOMY, coins } from '@roomate/content';
import { expect, it } from 'vitest';
import { RENT_COINS } from './story.ts';

it('the bill on the landing is the rent the game charges', () => {
  expect(RENT_COINS).toBeGreaterThan(0);
  expect(coins(RENT_COINS)).toBe(ECONOMY.rentAmount);
});
