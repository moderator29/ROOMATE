import { DAILY_STREAK, ECONOMY, coins } from '@roomate/content';
import { expect, it } from 'vitest';
import { NEWS, RENT_COINS, TOMORROW } from './story.ts';

it('the bill on the landing is the rent the game charges', () => {
  expect(RENT_COINS).toBeGreaterThan(0);
  expect(coins(RENT_COINS)).toBe(ECONOMY.rentAmount);
});

it('the calendar stops on the days the game marks', () => {
  const marked = TOMORROW.pages.map((page) => page.day).filter((day) => day > 2);
  expect(marked).toEqual(DAILY_STREAK.milestones.map((one) => one.days));
});

it('the calendar promises no coins, which would not reach the purse', () => {
  const said = JSON.stringify(TOMORROW);
  expect(said).not.toMatch(/coin|prize|reward|sign in/i);
  const numbers = new Set((said.match(/\d+/g) ?? []).map(Number));
  const days = new Set<number>(TOMORROW.pages.map((page) => page.day));
  expect([...numbers].filter((number) => !days.has(number))).toEqual([]);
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
