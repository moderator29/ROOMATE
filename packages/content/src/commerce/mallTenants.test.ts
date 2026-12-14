import { describe, expect, it } from 'vitest';
import { brandById } from '../brands/index.js';
import { MALL_UNITS } from '../mall/layout.js';
import { MALL_TENANCY, UNIT_TRADES, letMallUnits } from './mallTenants.js';

describe('the Glasswharf mall letting list', () => {
  const units = new Map(MALL_UNITS.map((unit) => [unit.id, unit]));

  it('lets only units the mall has, to brands the bible has', () => {
    for (const [unitId, brandId] of Object.entries(MALL_TENANCY)) {
      expect(units.has(unitId), unitId).toBe(true);
      expect(brandById(brandId), brandId).toBeDefined();
    }
  });

  it('puts every brand in a unit built for its trade', () => {
    for (const [unitId, brandId] of Object.entries(MALL_TENANCY)) {
      const unit = units.get(unitId);
      const brand = brandById(brandId);
      if (unit === undefined || brand === undefined) throw new Error(unitId);
      expect(UNIT_TRADES[unit.category], `${brandId} in ${unitId}`).toContain(brand.category);
    }
  });

  it('gives each brand one unit, except the cinema across two', () => {
    const counts = new Map<string, number>();
    for (const brandId of Object.values(MALL_TENANCY)) {
      counts.set(brandId, (counts.get(brandId) ?? 0) + 1);
    }
    for (const [brandId, count] of counts) {
      const limit = brandById(brandId)?.category === 'cinema' ? 2 : 1;
      expect(count, brandId).toBeLessThanOrEqual(limit);
    }
  });

  it('fills the mall without overwriting a unit the mall already let', () => {
    const let_ = letMallUnits();
    expect(let_).toHaveLength(MALL_UNITS.length);
    expect(let_.filter((unit) => unit.brandId !== null).length).toBe(
      Object.keys(MALL_TENANCY).length,
    );
    const first = MALL_UNITS.find((unit) => MALL_TENANCY[unit.id] === 'well-kept');
    if (first === undefined) throw new Error('the pharmacy unit is missing');
    const preset = letMallUnits([{ ...first, brandId: 'fullbar' }]);
    expect(preset[0]?.brandId).toBe('fullbar');
  });
});
