/** The map's words only change when a door does, so that is all it is drawn again for. */
import { describe, expect, it } from 'vitest';
import { CLOCK } from '@roomate/content';
import { hoursStep, mapMinute, openingEdges, openingOf, openingWord } from './format.ts';
import { openNow } from './live.ts';
import { REGISTRY } from './registry.ts';

describe('opening hours, a step at a time', () => {
  it('says at every minute of the day what the exact minute would say', () => {
    const edges = openingEdges(REGISTRY.records);
    expect(edges.length).toBeGreaterThan(3);
    const cities = [...new Set(REGISTRY.records.flatMap(({ city }) => city ?? []))];
    for (let minute = 0; minute < 1440; minute += 1) {
      const step = hoursStep(edges, minute);
      if (step === minute) continue;
      for (const record of REGISTRY.records) {
        expect(openingOf(record, step)).toEqual(openingOf(record, minute));
        expect(openingWord(record, step)).toEqual(openingWord(record, minute));
      }
      for (const city of cities) expect(openNow(step, city)).toBe(openNow(minute, city));
    }
  });

  it('has an answer where nothing ever shuts', () => {
    expect(hoursStep([], 700)).toBe(0);
  });
});

describe('the minute the map is drawn at', () => {
  const asleep = { day: CLOCK.startDay, minuteOfDay: 0 };
  it('is the hour a day begins at until the game runs', () => {
    expect(mapMinute(asleep, null)).toBe(CLOCK.startHour * 60);
  });
  it('is the hour a developer asks for, but never over a running clock', () => {
    expect(mapMinute(asleep, 15.2)).toBe(912);
    expect(mapMinute({ day: CLOCK.startDay, minuteOfDay: 600 }, 23)).toBe(600);
  });
});
