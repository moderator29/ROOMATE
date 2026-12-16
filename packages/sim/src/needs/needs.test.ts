import { describe, expect, it } from 'vitest';
import { NEEDS } from '@roomate/content';
import {
  applyNeedDeltas,
  createNeeds,
  criticalNeeds,
  hudMeters,
  needCrossings,
  needState,
  paidSoFar,
  stepNeeds,
} from './needs.js';

describe('needs', () => {
  it('decays each need at its own tuned rate over an hour', () => {
    const before = createNeeds({
      hunger: 100,
      energy: 100,
      hygiene: 100,
      social: 100,
      sanity: 100,
    });
    const after = stepNeeds(before, 1);
    expect(after.hunger).toBeCloseTo(100 - NEEDS.decayPerHour.hunger, 6);
    expect(after.energy).toBeCloseTo(100 - NEEDS.decayPerHour.energy, 6);
    expect(after.sanity).toBeCloseTo(100 - NEEDS.decayPerHour.sanity, 6);
  });

  it('scales with the time step rather than the call count', () => {
    const start = createNeeds({ hunger: 100 });
    const oneStep = stepNeeds(start, 2).hunger;
    const twoSteps = stepNeeds(stepNeeds(start, 1), 1).hunger;
    expect(oneStep).toBeCloseTo(twoSteps, 6);
  });

  it('never goes below zero or above a hundred', () => {
    expect(stepNeeds(createNeeds({ hunger: 1 }), 24).hunger).toBe(0);
    expect(applyNeedDeltas(createNeeds({ energy: 95 }), { energy: 100 }).energy).toBe(100);
    expect(applyNeedDeltas(createNeeds({ energy: 5 }), { energy: -100 }).energy).toBe(0);
  });

  it('does nothing for a zero or negative step', () => {
    const needs = createNeeds();
    expect(stepNeeds(needs, 0)).toBe(needs);
    expect(stepNeeds(needs, -1)).toBe(needs);
  });

  it('names the three bands off the tuned thresholds', () => {
    expect(needState(80)).toBe('ok');
    expect(needState(NEEDS.complainBelow - 1)).toBe('low');
    expect(needState(NEEDS.criticalBelow - 1)).toBe('critical');
  });

  it('reports a threshold crossing in both directions', () => {
    const before = createNeeds({ hunger: 30 });
    const after = applyNeedDeltas(before, { hunger: -10 });
    expect(needCrossings(before, after)).toEqual([{ need: 'hunger', from: 'ok', to: 'low' }]);
    expect(needCrossings(after, before)).toEqual([{ need: 'hunger', from: 'low', to: 'ok' }]);
  });

  it('drains sanity faster for every need in the critical band', () => {
    const calm = createNeeds({ hunger: 80, hygiene: 80, energy: 80, social: 80, sanity: 60 });
    const starving = createNeeds({ hunger: 5, hygiene: 80, energy: 80, social: 80, sanity: 60 });
    const wreck = createNeeds({ hunger: 5, hygiene: 5, energy: 80, social: 80, sanity: 60 });

    const calmSanity = stepNeeds(calm, 1).sanity;
    const starvingSanity = stepNeeds(starving, 1).sanity;
    const wreckSanity = stepNeeds(wreck, 1).sanity;

    expect(calmSanity - starvingSanity).toBeCloseTo(NEEDS.sanityPenaltyPerCriticalNeed, 6);
    expect(calmSanity - wreckSanity).toBeCloseTo(NEEDS.sanityPenaltyPerCriticalNeed * 2, 6);
  });

  it('lists the critical needs in a stable order', () => {
    expect(criticalNeeds(createNeeds({ hunger: 2, hygiene: 3 }))).toEqual(['hunger', 'hygiene']);
  });

  it('freezes a need a modifier scales to zero and fills one it gains', () => {
    const needs = createNeeds({ energy: 40, hunger: 40 });
    const after = stepNeeds(needs, 2, {
      rateScale: { hunger: 0 },
      gainPerHour: { energy: 20 },
    });
    expect(after.hunger).toBe(40);
    expect(after.energy).toBeCloseTo(40 + (20 - NEEDS.decayPerHour.energy) * 2, 6);
  });

  it('derives the three HUD meters the founder drew from the five it runs', () => {
    const meters = hudMeters(createNeeds({ energy: 60, hygiene: 40, hunger: 30, sanity: 90 }));
    expect(meters.health).toBe(50);
    expect(meters.hunger).toBe(30);
    expect(meters.sanity).toBe(90);
  });
});

describe('paidSoFar', () => {
  it('pays an interrupted action out to the share that was done', () => {
    expect(paidSoFar({ energy: 60, hunger: -10 }, 0.5)).toEqual({ energy: 30, hunger: -5 });
    expect(paidSoFar({ energy: 60 }, 2)).toEqual({ energy: 60 });
    expect(paidSoFar({ energy: 60 }, -1)).toEqual({ energy: 0 });
  });
});
