import { expect, it } from 'vitest';
import { tickClock, createClock, simMinutesFor, wholeMinute } from '@roomate/sim';
import { needLevel } from '../ui/index.ts';
import { steadily } from './steady.ts';

it('hands out a new time once a minute, and not on each of the eight pushes a second', () => {
  const keep = steadily<ReturnType<typeof createClock>>();
  const heard = new Set<object>();
  let clock = createClock();
  const from = clock.minuteOfDay;
  for (let push = 0; push < 80; push += 1) {
    const shown = keep(wholeMinute(clock));
    heard.add(shown);
    expect(shown.minuteOfDay).toBe(Math.floor(clock.minuteOfDay));
    clock = tickClock(clock, 0.125);
  }
  expect(simMinutesFor(80 * 0.125)).toBeCloseTo(clock.minuteOfDay - from, 6);
  expect(heard.size).toBeLessThanOrEqual(Math.ceil(simMinutesFor(80 * 0.125)) + 1);
  expect(heard.size).toBeLessThan(40);
});

it('is never a point behind, and never shows another colour for it', () => {
  const keep = steadily<{ hunger: number; sanity: number }>();
  for (let hunger = 60; hunger > 0; hunger -= 0.015) {
    const shown = keep({ hunger, sanity: 50 }).hunger;
    expect(Math.round(shown)).toBe(Math.round(hunger));
    expect(needLevel(Math.floor(shown) / 100)).toBe(needLevel(Math.floor(hunger) / 100));
  }
});

it('passes on at once what is not a drifting number, and looks inside the dirt on the floor', () => {
  const keep = steadily<{ rentDue: boolean; dirt: Readonly<Record<string, number>> }>();
  const first = keep({ rentDue: false, dirt: { hob: 12.2 } });
  expect(keep({ rentDue: false, dirt: { hob: 12.3 } })).toBe(first);
  expect(keep({ rentDue: true, dirt: { hob: 12.3 } }).rentDue).toBe(true);
  expect(keep({ rentDue: true, dirt: { hob: 0 } }).dirt).toEqual({ hob: 0 });
});
