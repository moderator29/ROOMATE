import { DAILY_STREAK, ECONOMY, coins } from '@roomate/content';
import { expect, it } from 'vitest';
import { NEWS, RENT_COINS, TOMORROW } from './story.ts';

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

it('the news runs newest first, down the stairs, and nothing is dated ahead of its day', () => {
  const days = NEWS.items.map((item) => item.dateTime);
  expect([...days].sort().reverse()).toEqual(days);
  expect(NEWS.items.map((item) => item.floor)).toEqual(['3', '2', '1', 'G']);
  for (const item of NEWS.items) {
    const day = new Date(`${item.dateTime}T12:00:00Z`).toLocaleDateString('en-GB', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
    expect(item.date).toBe(day);
  }
});
