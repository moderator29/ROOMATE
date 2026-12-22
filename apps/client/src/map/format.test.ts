/** The map's words only change when a door does, so that is all it is drawn again for. */
import { describe, expect, it } from 'vitest';
import { hoursStep, openingEdges, openingOf, openingWord } from './format.ts';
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
