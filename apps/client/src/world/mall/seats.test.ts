/** Everything a raccoon sits on in the mall is cut for one (`MALL_CUT`; `docs/DECISIONS.md`, 22 December). */

import { expect, it } from 'vitest';
import {
  MALL_BENCH_SEAT_Y,
  MALL_FOOD_COURT,
  MALL_UNITS,
  mallTenantById,
  unitContract,
} from '@roomate/content';
import { fitMarks } from './shopFit.ts';

/** The guard's limits: a seat, and a stool with a rail for the feet. */
const SEAT = 0.34;
const STOOL = 0.45;

it('seats nobody higher than the cut, in any shop', () => {
  expect(MALL_BENCH_SEAT_Y).toBeLessThanOrEqual(SEAT);
  expect(MALL_FOOD_COURT.seatY).toBeLessThanOrEqual(SEAT);
  let seats = 0;
  MALL_UNITS.forEach((unit, index) => {
    const brand = unit.brandId === null ? undefined : mallTenantById(unit.brandId);
    if (brand === undefined) return;
    const marks = fitMarks(unitContract(unit), brand, index * 7);
    for (const mark of marks) {
      if (mark.kind !== 'seat') continue;
      seats += 1;
      expect(mark.seatY, `${unit.id} ${brand.id}`).toBeDefined();
      const y = mark.seatY ?? 0;
      expect(y <= SEAT || Math.abs(y - STOOL) < 1e-6, `${unit.id} ${brand.id}: ${String(y)}`).toBe(
        true,
      );
    }
  });
  expect(seats).toBeGreaterThan(40);
});
