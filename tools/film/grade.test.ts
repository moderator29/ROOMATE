import { describe, expect, it } from 'vitest';
import { gradeFilter } from './grade.ts';

describe('a grade', () => {
  it('keeps grey grey, whatever the saturation', () => {
    const said = gradeFilter({ saturation: 1.18 });
    for (const to of ['r', 'g', 'b']) {
      const shares = [...said.matchAll(new RegExp(`${to}[rgb]=(-?[\\d.]+)`, 'g'))].map((m) =>
        Number(m[1]),
      );
      expect(shares).toHaveLength(3);
      expect(shares.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 3);
    }
  });
  it('refuses a curve that is not points', () => {
    expect(() => gradeFilter({ curve: "0/0',crop=1:1" })).toThrow('points');
  });
});
