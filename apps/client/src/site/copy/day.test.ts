import {
  CHORES,
  CLOCK,
  ECONOMY,
  FLATMATES,
  FLAT_WORK,
  INTERACTIONS,
  NEED_KEYS,
  PURSE,
  coins,
} from '@roomate/content';
import { expect, it } from 'vitest';
import { DAY, DAY_FACTS, FRIDGE, WRITERS } from './day.ts';

it('a day on the landing is as long as a day in the game', () => {
  expect(DAY_FACTS.dayMinutes).toBe((CLOCK.secondsPerSimHour * 24) / 60);
  expect(DAY_FACTS.sleepSpeed).toBe(CLOCK.sleepTimeScale);
});

it('the needs, chores and paid jobs are counted from the game', () => {
  expect(DAY_FACTS.needs).toBe(NEED_KEYS.length);
  expect(DAY_FACTS.chores).toBe(CHORES.length);
  const pay = CHORES.map((chore) => chore.reward);
  expect(coins(DAY_FACTS.choreLow)).toBe(Math.min(...pay));
  expect(coins(DAY_FACTS.choreHigh)).toBe(Math.max(...pay));
  expect(DAY_FACTS.gigs).toBe(FLAT_WORK.paidPerDay);
});

it('the money is the money the game starts with and charges', () => {
  expect(coins(DAY_FACTS.pocket)).toBe(PURSE.start);
  expect(coins(DAY_FACTS.jar)).toBe(ECONOMY.startBalance);
  expect(coins(DAY_FACTS.rent)).toBe(ECONOMY.rentAmount);
  expect(DAY_FACTS.rentEveryDays).toBe(ECONOMY.rentEveryDays);
  expect(coins(DAY_FACTS.lateFee)).toBe(ECONOMY.lateFee);
});

it('the rota runs forwards through one day, a line to an hour', () => {
  const hours = DAY.hours.map((hour) => hour.at);
  expect([...hours].sort()).toEqual(hours);
  expect(new Set(DAY.hours.map((hour) => hour.id)).size).toBe(DAY.hours.length);
  for (const hour of DAY.hours) {
    expect(hour.figure).toBeGreaterThan(0);
    for (const line of [hour.title, hour.plan, hour.unit, hour.note]) {
      expect(line.trim()).not.toBe('');
    }
  }
});

it('the notes are from the four who live in the flat', () => {
  expect(Object.keys(WRITERS).sort()).toEqual(FLATMATES.map((mate) => mate.id).sort());
});

it('the fridge can be opened and stared into in the game, as the page says', () => {
  expect(FRIDGE.inGame).toContain('in the game');
  const does = INTERACTIONS.filter((one) => one.kinds.includes('fridge')).map((one) => one.id);
  expect(does).toContain('fridge-open');
  expect(does).toContain('fridge-raid');
});
