import { describe, expect, it } from 'vitest';
import { HOME_UNIT, MARKET_BUILDING, SEED_PLACES, TRAVEL_MODES } from '@roomate/content';
import { placeId } from './address.js';
import { worldGraphFrom } from './graph.js';
import { canAfford, travelBetween, travelCost, travelOptions } from './travel.js';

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
    // Under the fare table's floor, which is 60 m: room to room, or across
    // a landing. Nobody takes a cab to the kitchen.
    const options = travelOptions(40, TRAVEL_MODES);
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

  it('prices a real journey across the world graph', () => {
    const graph = worldGraphFrom(SEED_PLACES);
    const options = travelBetween(
      graph,
      placeId(...HOME_UNIT.split('/')),
      placeId(...MARKET_BUILDING.split('/')),
      TRAVEL_MODES,
    );
    const walk = options.find((option) => option.mode.id === 'walk');
    const cab = options.find((option) => option.mode.id === 'cab');
    // Market Row is a walk across the neighbourhood. The cab is offered,
    // because the player is allowed to make a bad decision, and it is a bad
    // decision: it costs coins and, once the wait is counted, more minutes.
    expect(walk?.offered).toBe(true);
    expect(walk?.coins).toBe(0);
    expect(cab?.offered).toBe(true);
    expect(cab?.coins).toBeGreaterThan(0);
    expect(cab?.minutes).toBeGreaterThan(walk?.minutes ?? 0);
  });
});
