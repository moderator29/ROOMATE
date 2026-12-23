import { describe, expect, it } from 'vitest';
import { interactionsForKind, type Interactable, type Needs } from '@roomate/sim';
import type { InteractionTargetKind } from '@roomate/content';
import { bestNow } from './bestNow.ts';

const FINE: Needs = { hunger: 90, energy: 90, hygiene: 90, social: 90, sanity: 90 };

const thing = (kind: InteractionTargetKind, distance: number): Interactable => ({
  objectId: kind,
  kind,
  room: 'kitchen',
  distance,
  interactions: interactionsForKind(kind),
  incidental: false,
});

const AROUND = [thing('sink', 0.5), thing('fridge', 1.2), thing('sofa', 2.4)];

describe('what is best to do now', () => {
  it('says nothing when nothing is wrong', () => {
    expect(bestNow(AROUND, FINE, 90)).toBeNull();
  });

  it('answers the lowest need with something that lifts it', () => {
    const best = bestNow(AROUND, { ...FINE, hunger: 18 }, 90);
    expect(best?.item.kind).toBe('fridge');
    expect(best?.why).toEqual({ kind: 'low', need: 'hunger' });
    expect(best?.def.needDeltas.hunger).toBeGreaterThan(0);
  });

  it('passes over a need nothing here can help', () => {
    const best = bestNow([thing('fridge', 1)], { ...FINE, hygiene: 5, hunger: 20 }, 90);
    expect(best?.why).toEqual({ kind: 'low', need: 'hunger' });
  });

  it('puts a filthy flat before a need that can wait, and after one that cannot', () => {
    expect(bestNow(AROUND, { ...FINE, hunger: 45 }, 20)?.why).toEqual({ kind: 'mess' });
    expect(bestNow(AROUND, { ...FINE, hunger: 12 }, 20)?.why.kind).toBe('low');
  });
});
