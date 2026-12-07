import { describe, expect, it } from 'vitest';
import { ECONOMY, NEEDS } from '@roomate/content';
import { nextStep, needLabel } from './nextStep.ts';

const FINE = { hunger: 80, energy: 80, hygiene: 80, social: 80, sanity: 80 };

describe('what to do next', () => {
  it('names the raccoon before the flat or the money', () => {
    const step = nextStep({
      needs: { ...FINE, hunger: NEEDS.complainBelow - 1 },
      cleanliness: 0,
      balance: 0,
    });
    expect(step).toEqual({ kind: 'need', need: 'hunger' });
  });

  it('picks the lowest meter when two are low', () => {
    const step = nextStep({
      needs: { ...FINE, hunger: 20, energy: 8 },
      cleanliness: 90,
      balance: ECONOMY.rentAmount,
    });
    expect(step).toEqual({ kind: 'need', need: 'energy' });
  });

  it('tells a grimy flat from a merely messy one', () => {
    const grimy = nextStep({ needs: FINE, cleanliness: ECONOMY.grimyBelow - 1, balance: 0 });
    const messy = nextStep({ needs: FINE, cleanliness: ECONOMY.messyBelow - 1, balance: 0 });
    expect(grimy.kind).toBe('clean');
    expect(messy.kind).toBe('chores');
  });

  it('falls back to the rent when nothing else is wrong', () => {
    const step = nextStep({ needs: FINE, cleanliness: 90, balance: ECONOMY.rentAmount - 1 });
    expect(step.kind).toBe('rent');
  });

  it('says nothing is burning when nothing is', () => {
    const step = nextStep({ needs: FINE, cleanliness: 90, balance: ECONOMY.rentAmount });
    expect(step.kind).toBe('none');
  });

  it('calls a need what the interface calls it', () => {
    expect(needLabel('hunger')).toBe('Food');
  });
});
