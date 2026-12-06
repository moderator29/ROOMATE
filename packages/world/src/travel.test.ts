import { describe, expect, it } from 'vitest';
import { TRAVEL_MODES } from '@roomate/content';
import { canAfford, travelCost, travelOptions } from './travel.js';

const walk = TRAVEL_MODES[0];
const cab = TRAVEL_MODES[1];

describe('getting around', () => {
  it('charges nothing for walking, and plenty of minutes', () => {
    const cost = travelCost(walk, 900);
    expect(cost.coins).toBe(0);
    expect(cost.minutes).toBeGreaterThan(10);
  });

  it('charges the cab in coins and in minutes, waiting included', () => {
    const cost = travelCost(cab, 900);
    expect(cost.coins).toBeGreaterThan(0);
    expect(cost.minutes).toBeGreaterThan(cab.waitMinutes);
    expect(cost.minutes).toBeLessThan(travelCost(walk, 900).minutes);
  });

  it('does not offer a cab for a journey you can see the end of', () => {
    const options = travelOptions(60, TRAVEL_MODES);
    const offer = options.find((option) => option.mode.id === 'cab');
    expect(offer?.offered).toBe(false);
    expect(options.find((option) => option.mode.id === 'walk')?.offered).toBe(true);
  });

  it('knows when the purse cannot take it', () => {
    const [fastest] = travelOptions(2000, TRAVEL_MODES);
    if (fastest === undefined) throw new Error('no option');
    expect(canAfford(fastest, 0)).toBe(false);
    expect(canAfford(fastest, 1_000_000)).toBe(true);
  });

  it('puts the quickest way first', () => {
    const options = travelOptions(2000, TRAVEL_MODES);
    expect(options[0]?.mode.id).toBe('cab');
  });
});
