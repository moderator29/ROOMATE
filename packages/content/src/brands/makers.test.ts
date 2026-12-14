import { describe, expect, it } from 'vitest';
import { VEHICLE_KINDS } from '../transit/vehicles.js';
import {
  BRANDS,
  CAR_SEGMENTS,
  MAKER_TIER_PRICE,
  VEHICLE_MAKERS,
  VehicleMakerSchema,
  brandById,
  vehicleMakerById,
  type MakerTier,
} from './index.js';

const TIERS: readonly MakerTier[] = ['affordable', 'middle', 'premium', 'extreme'];

describe('vehicle makers', () => {
  it('pass the schema: word limits, real colours, badges in the box', () => {
    for (const maker of VEHICLE_MAKERS) {
      const parsed = VehicleMakerSchema.safeParse(maker);
      expect(parsed.success, `${maker.id}: ${JSON.stringify(parsed.error?.issues)}`).toBe(true);
    }
  });

  it('make a whole market: cars and two wheels at every tier', () => {
    for (const tier of TIERS) {
      for (const wheels of ['four', 'two'] as const) {
        expect(
          VEHICLE_MAKERS.some((maker) => maker.tier === tier && maker.wheels === wheels),
          `${wheels} wheels at ${tier}`,
        ).toBe(true);
      }
    }
  });

  it('cover every class in the founder’s list', () => {
    const covered = new Set(VEHICLE_MAKERS.flatMap((maker) => maker.segments));
    for (const segment of [
      'supercar',
      'hypercar',
      'executive-sedan',
      'sports-coupe',
      'luxury-suv',
      'suv',
      'off-road',
      'convertible',
      'roadster',
      'hatchback',
      'sedan',
      'pickup',
      'van',
      'taxi',
      'superbike',
      'sports-bike',
      'naked',
      'cruiser',
      'touring',
      'adventure',
      'cafe-racer',
      'commuter-motorcycle',
      'maxi-scooter',
      'retro-scooter',
      'electric-scooter',
      'scooter',
    ] as const) {
      expect(covered.has(segment), segment).toBe(true);
    }
  });

  it('build only their own kind of vehicle', () => {
    for (const maker of VEHICLE_MAKERS) {
      for (const segment of maker.segments) {
        expect(CAR_SEGMENTS.has(segment), `${maker.id} ${segment}`).toBe(maker.wheels === 'four');
      }
    }
  });

  it('have names, badges and colours of their own, apart from every brand', () => {
    const names = [...BRANDS, ...VEHICLE_MAKERS].map((entry) => entry.name.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
    const ids = [...BRANDS, ...VEHICLE_MAKERS].map((entry) => entry.id);
    expect(new Set(ids).size).toBe(ids.length);
    const badges = VEHICLE_MAKERS.map((maker) => JSON.stringify(maker.badge.shapes));
    expect(new Set(badges).size).toBe(badges.length);
    const palettes = VEHICLE_MAKERS.map((maker) => JSON.stringify(maker.palette));
    expect(new Set(palettes).size).toBe(palettes.length);
  });

  it('sell through a dealer that has the kinds on its floor, or a showroom of their own', () => {
    for (const maker of VEHICLE_MAKERS) {
      for (const kind of maker.kinds) {
        expect(
          VEHICLE_KINDS.some((entry) => entry.id === kind),
          `${maker.id} ${kind}`,
        ).toBe(true);
      }
      if (maker.dealership.soldAt === 'own') {
        expect(maker.tier === 'premium' || maker.tier === 'extreme', maker.id).toBe(true);
        continue;
      }
      const dealer = brandById(maker.dealership.soldAt);
      expect(dealer?.category, maker.id).toBe('car-dealer');
      for (const kind of maker.kinds) {
        expect(dealer?.vehicles ?? [], `${maker.id} ${kind}`).toContain(kind);
      }
    }
  });

  it('keep the rungs of the market apart in price', () => {
    const order = TIERS.map((tier) => MAKER_TIER_PRICE[tier]);
    for (let i = 1; i < order.length; i += 1) {
      expect(order[i] ?? 0).toBeGreaterThan(order[i - 1] ?? 0);
    }
  });

  it('find a maker by id', () => {
    expect(vehicleMakerById('pebble')?.name).toBe('Pebble');
    expect(vehicleMakerById('nobody')).toBeUndefined();
  });
});
