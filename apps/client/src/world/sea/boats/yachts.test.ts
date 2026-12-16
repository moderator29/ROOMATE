import { describe, expect, it } from 'vitest';
import { BOAT_OWNERS, YACHTS, YACHT_DESIGNS, YACHT_ROW, boatOwner } from '@roomate/content';
import { yachtLayout, yachtParts } from './yachtKit.ts';

describe('the yachts', () => {
  it('draws at least three designs from about 18 m to 45 m', () => {
    const lengths = Object.values(YACHT_DESIGNS).map((d) => d.length);
    expect(lengths.length).toBeGreaterThanOrEqual(3);
    expect(Math.min(...lengths)).toBeLessThanOrEqual(18);
    expect(Math.max(...lengths)).toBeGreaterThanOrEqual(45);
  });

  it('names every yacht once, with an owner', () => {
    expect(new Set(YACHTS.map((y) => y.name)).size).toBe(YACHTS.length);
    for (const y of YACHTS) expect(BOAT_OWNERS).toContain(boatOwner(y.name));
  });

  it('moors the row along the pontoon without two hulls overlapping', () => {
    const moored = YACHTS.filter((y) => !y.anchored);
    for (const a of moored) {
      const da = YACHT_DESIGNS[a.design];
      expect(da).toBeDefined();
      if (da === undefined) continue;
      expect(a.x - da.length / 2).toBeGreaterThanOrEqual(YACHT_ROW.fromX - 2);
      expect(a.x + da.length / 2).toBeLessThanOrEqual(YACHT_ROW.toX);
      for (const b of moored) {
        const db = YACHT_DESIGNS[b.design];
        if (
          a === b ||
          db === undefined ||
          Math.sign(a.z - YACHT_ROW.z) !== Math.sign(b.z - YACHT_ROW.z)
        )
          continue;
        expect(Math.abs(a.x - b.x)).toBeGreaterThanOrEqual((da.length + db.length) / 2);
      }
    }
  });

  it('opens one saloon, and builds every design whole', () => {
    expect(YACHTS.filter((y) => y.hero)).toHaveLength(1);
    for (const design of Object.values(YACHT_DESIGNS)) {
      const parts = yachtParts(design, false);
      expect(parts.hull).not.toBeNull();
      expect(parts.white).not.toBeNull();
      expect(parts.glass).not.toBeNull();
      const s = yachtLayout(design).saloon;
      expect(s.toX).toBeGreaterThan(s.fromX);
    }
  });
});
