import { describe, expect, it } from 'vitest';
import {
  ESCALATOR_RUN,
  MALL_BRIDGES,
  MALL_ESCALATORS,
  MALL_FOOTPRINT,
  MALL_LIFTS,
  MALL_LEVELS,
  MALL_UNITS,
  MALL_VOID,
  mallLevelY,
} from './index.js';
import { MALL_STOREY } from './tuning.js';

describe('Quay Galleria layout', () => {
  it('keeps one mall storey, inside the 5 to 6 m band, on every level', () => {
    expect(MALL_STOREY.height).toBeGreaterThanOrEqual(5);
    expect(MALL_STOREY.height).toBeLessThanOrEqual(6);
    for (let i = 1; i < MALL_LEVELS.length; i += 1) {
      expect((MALL_LEVELS[i]?.y ?? 0) - (MALL_LEVELS[i - 1]?.y ?? 0)).toBeCloseTo(
        MALL_STOREY.height,
        9,
      );
    }
  });

  it('lands every escalator on a floor at both ends, one storey apart', () => {
    for (const escalator of MALL_ESCALATORS) {
      expect(mallLevelY(escalator.to) - mallLevelY(escalator.from)).toBeCloseTo(
        MALL_STOREY.height,
        9,
      );
      const top = escalator.x + escalator.heading * ESCALATOR_RUN;
      const onBridge = (level: string, x: number): boolean =>
        MALL_BRIDGES.some((b) => b.level === level && x >= b.x0 - 0.01 && x <= b.x1 + 0.01);
      expect(onBridge(escalator.to, top)).toBe(true);
      if (escalator.from !== 'g') expect(onBridge(escalator.from, escalator.x)).toBe(true);
    }
  });

  it('pairs every escalator with one running the other way beside it', () => {
    for (const escalator of MALL_ESCALATORS) {
      const partner = MALL_ESCALATORS.find(
        (other) =>
          other.from === escalator.from && other.id !== escalator.id && other.x === escalator.x,
      );
      expect(partner?.direction).not.toBe(escalator.direction);
    }
  });

  it('stands the lifts in the void and serves the car park', () => {
    for (const lift of MALL_LIFTS) {
      expect(lift.x).toBeGreaterThan(MALL_VOID.x0);
      expect(lift.x).toBeLessThan(MALL_VOID.x1);
      expect(lift.stops).toContain('p1');
      expect(lift.stops).toContain('l2');
    }
  });

  it('lays shop units inside the building without overlapping', () => {
    for (const unit of MALL_UNITS) {
      expect(unit.x0).toBeGreaterThanOrEqual(MALL_FOOTPRINT.x0);
      expect(unit.x1).toBeLessThanOrEqual(MALL_FOOTPRINT.x1);
      expect(unit.brandId).toBeNull();
      for (const other of MALL_UNITS) {
        if (other === unit || other.level !== unit.level || other.side !== unit.side) continue;
        expect(unit.x1 <= other.x0 || other.x1 <= unit.x0).toBe(true);
      }
    }
    expect(new Set(MALL_UNITS.map((unit) => unit.id)).size).toBe(MALL_UNITS.length);
  });
});
