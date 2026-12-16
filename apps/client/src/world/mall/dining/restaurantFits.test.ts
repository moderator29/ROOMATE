import { describe, expect, it } from 'vitest';
import { MALL_UNITS, RESTAURANT_LOOKS, mallTenantById, unitContract } from '@roomate/content';
import { fitMarks } from '../shopFit.ts';
import { diningPrint } from './print/atlas.ts';

const RESTAURANT_UNITS = MALL_UNITS.filter(
  (unit) => unit.brandId !== null && RESTAURANT_LOOKS.some((look) => look.brandId === unit.brandId),
);

function marksOf(unit: (typeof MALL_UNITS)[number]): ReturnType<typeof fitMarks> {
  const brand = unit.brandId === null ? undefined : mallTenantById(unit.brandId);
  if (brand === undefined) throw new Error(`no brand for ${unit.id}`);
  return fitMarks(unitContract(unit), brand, 0);
}

describe('restaurant fit-outs', () => {
  it('fits every restaurant in the mall from its own look', () => {
    const fitted = new Set(RESTAURANT_UNITS.map((unit) => unit.brandId));
    for (const look of RESTAURANT_LOOKS) expect(fitted.has(look.brandId), look.brandId).toBe(true);
  });

  it.each(RESTAURANT_UNITS.map((unit) => [unit.brandId ?? '', unit] as const))(
    '%s leaves seats, a till, a queue and somebody working',
    (_id, unit) => {
      const marks = marksOf(unit);
      const count = (kind: string): number => marks.filter((m) => m.kind === kind).length;
      expect(count('seat')).toBeGreaterThanOrEqual(10);
      expect(count('till')).toBe(1);
      expect(count('queue')).toBeGreaterThanOrEqual(1);
      expect(count('staff') + count('cook')).toBeGreaterThanOrEqual(2);
    },
  );

  it.each(RESTAURANT_UNITS.map((unit) => [unit.brandId ?? '', unit] as const))(
    '%s keeps its seats inside the room and off the walk from the doors',
    (_id, unit) => {
      const contract = unitContract(unit);
      for (const mark of marksOf(unit)) {
        expect(Math.abs(mark.u)).toBeLessThan(contract.frontage / 2 - 0.2);
        expect(mark.d).toBeGreaterThan(0.2);
        expect(mark.d).toBeLessThan(contract.depth - 0.2);
        if (mark.kind === 'seat') expect(Math.abs(mark.u)).toBeGreaterThan(0.55);
      }
    },
  );

  it('prints every restaurant writing and pictures into the one atlas without running out', () => {
    for (const unit of RESTAURANT_UNITS) marksOf(unit);
    const atlas = diningPrint();
    expect(atlas.overflowed()).toBe(false);
  });
});
