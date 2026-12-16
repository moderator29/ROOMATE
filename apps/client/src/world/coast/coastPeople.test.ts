import { describe, expect, it } from 'vitest';
import { COAST_ARRIVAL, COAST_PEOPLE_SPACING } from '@roomate/content';
import { coastPeople, spaced } from './coastPeople.ts';

describe('the people at Gull Point halt', () => {
  const deck = coastPeople().deck;

  it('leave the arrival spot clear', () => {
    for (const p of deck) {
      expect(Math.hypot(p.x - COAST_ARRIVAL.x, p.z - COAST_ARRIVAL.z)).toBeGreaterThanOrEqual(
        COAST_PEOPLE_SPACING.arrivalClearM,
      );
    }
  });

  it('never share a spot on the platform', () => {
    deck.forEach((a, i) => {
      deck.slice(i + 1).forEach((b) => {
        expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(
          COAST_PEOPLE_SPACING.apartM - 1e-6,
        );
      });
    });
  });

  it('step a waiter along when two are set on one spot', () => {
    const at = { x: 0, z: 3, deck: true, facing: 0, activity: 'standing' as const };
    const out = spaced([at, at]);
    expect(out).toHaveLength(2);
    expect(Math.abs((out[1]?.x ?? 0) - (out[0]?.x ?? 0))).toBeGreaterThanOrEqual(
      COAST_PEOPLE_SPACING.apartM,
    );
  });
});
