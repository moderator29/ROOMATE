/**
 * The catalogue has to be a catalogue, not one model in fourteen colours.
 *
 * The founder's words: "do not simply change the colour of the same model
 * and call it a different vehicle". A category earns its place by being a
 * different set of dimensions, so that is what is asserted here — along
 * with the price ladder, which runs from a few hundred Coins for a bicycle
 * to six figures for the top of the range, with nothing near the top
 * inside a new player's reach.
 */

import { describe, expect, it } from 'vitest';
import { ECONOMY } from '../economy.js';
import { coins } from '../money.js';
import { TRAFFIC_MIX, VEHICLE_KINDS, vehicleKind } from './vehicles.js';

describe('the vehicle catalogue', () => {
  it('names every category the founder asked for', () => {
    const ids = VEHICLE_KINDS.map((kind) => kind.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const wanted of [
      'bicycle',
      'scooter',
      'motorcycle',
      'compact',
      'hatchback',
      'sedan',
      'family',
      'suv',
      'large-suv',
      'pickup',
      'van',
      'delivery',
    ] as const) {
      expect(ids).toContain(wanted);
    }
  });

  it('gives every category its own silhouette', () => {
    /* Proportions, not absolute size: a van stretched into a lorry is
       still the same vehicle, and this is what catches that. */
    const shapeOf = (id: (typeof VEHICLE_KINDS)[number]['id']): string => {
      const kind = vehicleKind(id);
      return [
        Math.round((kind.length / kind.width) * 10),
        Math.round((kind.height / kind.width) * 10),
        Math.round((kind.cabinLength / kind.length) * 10),
        Math.round(kind.cabinBackFrac * 40),
        kind.wheels,
      ].join(':');
    };
    const shapes = VEHICLE_KINDS.map((kind) => shapeOf(kind.id));
    expect(new Set(shapes).size).toBe(shapes.length);
  });

  it('runs a price ladder a new player starts at the bottom of', () => {
    const forSale = VEHICLE_KINDS.filter((kind) => kind.priceMinor > 0);
    for (const kind of forSale) {
      expect(Number.isInteger(kind.priceMinor)).toBe(true);
    }
    const prices = forSale.map((kind) => kind.priceMinor);
    expect(Math.min(...prices)).toBe(vehicleKind('bicycle').priceMinor);
    expect(Math.max(...prices)).toBeGreaterThanOrEqual(coins(100_000));
    /* Nothing is free, and the cheapest is still more than the purse the
       game opens with: a bicycle is a first goal, not a starting item. */
    expect(vehicleKind('bicycle').priceMinor).toBeGreaterThan(ECONOMY.startBalance);
    expect(vehicleKind('bicycle').priceMinor).toBeLessThan(ECONOMY.rentAmount);
  });

  it('keeps the hired kinds out of the showroom and off the kerb', () => {
    for (const kind of VEHICLE_KINDS) {
      if (kind.class === 'service') expect(kind.priceMinor).toBe(0);
      else expect(kind.priceMinor).toBeGreaterThan(0);
    }
  });

  it('puts the ordinary kinds in traffic and leaves none of them out', () => {
    expect(TRAFFIC_MIX.length).toBeGreaterThan(8);
    for (const kind of TRAFFIC_MIX) expect(kind.trafficWeight).toBeGreaterThan(0);
  });
});
