/**
 * Buying a vehicle, held to the four rules in `docs/VEHICLE-CONTRACT.md`.
 *
 * The founder's own words for the ones that matter most: the coins come
 * off exactly once even if the button is pressed twice, the price is never
 * taken from the caller, and a player who cannot afford something is told
 * by how much rather than handed a dead grey button.
 */

import { describe, expect, it } from 'vitest';
import { GARAGE, coins, vehicleKind } from '@roomate/content';
import { openWallet } from '../economy/wallet.js';
import { emptyInventory } from '../items/owned.js';
import type { Holdings } from '../items/purchase.js';
import {
  EMPTY_GARAGE,
  VEHICLE_REFUSAL,
  buyVehicle,
  forecourt,
  groupOf,
  keepsVehicle,
  sellVehicle,
  sizeOf,
} from './owning.js';

const AT = { day: 3, minuteOfDay: 600 } as const;

function purse(amountMinor: number): Holdings {
  return {
    wallet: { ...openWallet('tester'), balanceMinor: amountMinor },
    inventory: emptyInventory(),
  };
}

describe('buying a vehicle', () => {
  it('takes the catalogue price, which the caller never names', () => {
    const bicycle = vehicleKind('bicycle');
    const bought = buyVehicle(purse(coins(1_000)), EMPTY_GARAGE, 'bicycle', AT, 'req-1');
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    expect(bought.paidMinor).toBe(bicycle.priceMinor);
    expect(bought.leftMinor).toBe(coins(1_000) - bicycle.priceMinor);
    expect(bought.garage.vehicles).toHaveLength(1);
    expect(bought.vehicle.kindId).toBe('bicycle');
    expect(bought.vehicle.keptAt).toBe('home-kerb');
  });

  it('charges once however many times the button is pressed', () => {
    const first = buyVehicle(purse(coins(1_000)), EMPTY_GARAGE, 'bicycle', AT, 'req-1');
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const again = buyVehicle(first.holdings, first.garage, 'bicycle', AT, 'req-1');
    expect(again.ok).toBe(true);
    if (!again.ok) return;
    expect(again.repeat).toBe(true);
    expect(again.holdings.wallet.balanceMinor).toBe(first.holdings.wallet.balanceMinor);
    expect(again.garage.vehicles).toHaveLength(1);
  });

  it('says by how much a player is short, and moves nothing', () => {
    const thin = purse(coins(100));
    const refused = buyVehicle(thin, EMPTY_GARAGE, 'bicycle', AT, 'req-2');
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect(refused.reason).toBe(VEHICLE_REFUSAL.short);
    expect(refused.shortByMinor).toBe(vehicleKind('bicycle').priceMinor - coins(100));
  });

  it('refuses what is not sold, what is hired, and a second of the same', () => {
    const rich = purse(coins(500_000));
    const unknown = buyVehicle(rich, EMPTY_GARAGE, 'hovercraft', AT, 'a');
    expect(unknown.ok).toBe(false);
    if (!unknown.ok) expect(unknown.reason).toBe(VEHICLE_REFUSAL.unknown);

    const hired = buyVehicle(rich, EMPTY_GARAGE, 'coach', AT, 'b');
    expect(hired.ok).toBe(false);
    if (!hired.ok) expect(hired.reason).toBe(VEHICLE_REFUSAL.notForSale);

    const one = buyVehicle(rich, EMPTY_GARAGE, 'compact', AT, 'c');
    expect(one.ok).toBe(true);
    if (!one.ok) return;
    const two = buyVehicle(one.holdings, one.garage, 'compact', AT, 'd');
    expect(two.ok).toBe(false);
    if (!two.ok) expect(two.reason).toBe(VEHICLE_REFUSAL.owned);
    expect(keepsVehicle(one.garage, 'compact')).toBe(true);
  });

  it('refuses while the forecourt is shut', () => {
    const shut = buyVehicle(purse(coins(1_000)), EMPTY_GARAGE, 'bicycle', AT, 'e', false);
    expect(shut.ok).toBe(false);
    if (!shut.ok) expect(shut.reason).toBe(VEHICLE_REFUSAL.shut);
  });

  it('keeps no more than the kerb outside holds', () => {
    let holdings = purse(coins(500_000));
    let garage = EMPTY_GARAGE;
    for (const id of ['bicycle', 'scooter', 'compact'] as const) {
      const got = buyVehicle(holdings, garage, id, AT, `fill-${id}`);
      expect(got.ok).toBe(true);
      if (!got.ok) return;
      holdings = got.holdings;
      garage = got.garage;
    }
    expect(garage.vehicles).toHaveLength(GARAGE.keptLimit);
    const over = buyVehicle(holdings, garage, 'sedan', AT, 'over');
    expect(over.ok).toBe(false);
    if (!over.ok) expect(over.reason).toBe(VEHICLE_REFUSAL.full);
  });

  it('gives the same paint to the same purchase on every device', () => {
    const one = buyVehicle(purse(coins(50_000)), EMPTY_GARAGE, 'hatchback', AT, 'x');
    const two = buyVehicle(purse(coins(50_000)), EMPTY_GARAGE, 'hatchback', AT, 'x');
    expect(one.ok && two.ok).toBe(true);
    if (!one.ok || !two.ok) return;
    expect(one.vehicle.colour).toBe(two.vehicle.colour);
    expect(vehicleKind('hatchback').colours).toContain(one.vehicle.colour);
  });

  it('pays something back when one is sold, and takes it off the kerb', () => {
    const bought = buyVehicle(purse(coins(50_000)), EMPTY_GARAGE, 'hatchback', AT, 'y');
    expect(bought.ok).toBe(true);
    if (!bought.ok) return;
    const sold = sellVehicle(bought.holdings, bought.garage, bought.vehicle.id, AT);
    expect(sold.ok).toBe(true);
    if (!sold.ok || !('garage' in sold)) return;
    expect(sold.garage.vehicles).toHaveLength(0);
    expect(sold.paidMinor).toBeLessThan(bought.paidMinor);
    expect(sold.leftMinor).toBeGreaterThan(bought.leftMinor);
  });
});

describe('the forecourt the screen reads', () => {
  it('lists everything cheapest first, with a reason on what is out of reach', () => {
    const court = forecourt(purse(coins(1_000)), EMPTY_GARAGE);
    expect(court.open).toBe(true);
    expect(court.closedLine).toBeNull();
    expect(court.dealerName).toBe(GARAGE.dealerName);
    const prices = court.offers.map((offer) => offer.priceMinor);
    expect([...prices].sort((a, b) => a - b)).toEqual(prices);

    const bicycle = court.offers.find((offer) => offer.id === 'bicycle');
    expect(bicycle?.state.kind).toBe('ready');
    const top = court.offers[court.offers.length - 1];
    expect(top?.state.kind).toBe('short');
    if (top?.state.kind === 'short') {
      expect(top.state.line).toMatch(/Short by/);
      expect(top.state.shortByMinor).toBeGreaterThan(0);
    }
    /* Nothing is hidden: the car you cannot afford is the reason to work. */
    expect(court.offers.length).toBeGreaterThan(10);
    for (const offer of court.offers) {
      expect(offer.line.length).toBeGreaterThan(0);
      expect(offer.facts.length).toBeGreaterThan(1);
    }
  });

  it('groups and sizes a vehicle by what it is, not by its name', () => {
    expect(groupOf(vehicleKind('bicycle'))).toBe('bike');
    expect(groupOf(vehicleKind('van'))).toBe('van');
    expect(groupOf(vehicleKind('sedan'))).toBe('car');
    expect(sizeOf(vehicleKind('bicycle'))).toBe('small');
    expect(sizeOf(vehicleKind('delivery'))).toBe('large');
  });

  it('says the forecourt is shut rather than offering a dead button', () => {
    const court = forecourt(purse(coins(500_000)), EMPTY_GARAGE, false);
    expect(court.closedLine).toBe(VEHICLE_REFUSAL.shut);
    for (const offer of court.offers) {
      expect(offer.state.kind).toBe('unavailable');
    }
  });
});
