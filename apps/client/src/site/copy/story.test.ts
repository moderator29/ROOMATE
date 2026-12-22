import { DAILY_STREAK, ECONOMY, coins } from '@roomate/content';
import { expect, it } from 'vitest';
import { RENT_COINS, TOMORROW } from './story.ts';

it('the bill on the landing is the rent the game charges', () => {
  expect(RENT_COINS).toBeGreaterThan(0);
  expect(coins(RENT_COINS)).toBe(ECONOMY.rentAmount);
});

it('the calendar pays on the days the game pays, and the same coins', () => {
  const paid = TOMORROW.pages.flatMap((page) =>
    page.coins === null ? [] : [{ days: page.day, rewardMinor: coins(page.coins) }],
  );
  expect(paid).toEqual(DAILY_STREAK.milestones);
});
