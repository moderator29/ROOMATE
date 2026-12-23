import { describe, expect, it } from 'vitest';
import { INTERACTIONS, NEEDS } from '@roomate/content';
import { createNeeds, stepNeeds } from './needs.js';
import { paidByTheHour, stepRest } from './rest.js';

const RESTS = INTERACTIONS.filter((one) => paidByTheHour(one.verb));

/** The whole of a rest in five minute steps, as the flat's clock takes it. */
function through(id: string, energy: number): number[] {
  const def = INTERACTIONS.find((one) => one.id === id);
  if (def === undefined) throw new Error(`no ${id}`);
  let needs = createNeeds({ energy });
  let left = def.durationMinutes;
  const bar = [needs.energy];
  while (left > 0) {
    needs = stepNeeds(needs, 5 / 60);
    needs = stepRest(
      needs,
      {
        verb: def.verb,
        needDeltas: def.needDeltas,
        totalMinutes: def.durationMinutes,
        remainingMinutes: left,
      },
      5,
    );
    left -= 5;
    bar.push(needs.energy);
  }
  return bar;
}

describe('rest, paid by the hour', () => {
  it('has a bed, a sofa and the rug to try it on', () => {
    expect(RESTS.length).toBeGreaterThanOrEqual(4);
  });

  it.each(RESTS.map((one) => one.id))('%s never leaves him more tired than before', (id) => {
    const bar = through(id, 30);
    bar.slice(1).forEach((value, i) => expect(value).toBeGreaterThanOrEqual(bar[i] ?? 0));
  });

  it('fills the bar by the morning, even from nothing', () => {
    expect(through('bed-sleep', NEEDS.min).at(-1)).toBeGreaterThan(70);
    expect(through('bed-sleep', 57).at(-1)).toBe(NEEDS.max);
  });

  it('pays the whole of it once, however long the last step is', () => {
    const rest = {
      verb: 'sleep',
      needDeltas: { sanity: 20 },
      totalMinutes: 100,
      remainingMinutes: 100,
    };
    const needs = createNeeds({ sanity: 10 });
    expect(stepRest(needs, rest, 900).sanity).toBeCloseTo(30, 6);
    expect(stepRest(needs, { ...rest, remainingMinutes: 0 }, 900).sanity).toBe(10);
  });

  it('leaves every other action to be paid when it is done', () => {
    const needs = createNeeds({ energy: 40 });
    const work = {
      verb: 'work',
      needDeltas: { energy: 50 },
      totalMinutes: 60,
      remainingMinutes: 60,
    };
    expect(stepRest(needs, work, 30)).toBe(needs);
  });
});
