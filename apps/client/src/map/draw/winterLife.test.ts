import { describe, expect, it } from 'vitest';
import { RIVER_LINE, onRiver } from '@roomate/content';
import { cityDrawing } from './city.ts';
import { SKATERS, chimneys, skaterAt } from './paintWinterLife.ts';

describe('winter by itself', () => {
  it('keeps every skater on the ice at the edge of the river', () => {
    for (const skater of SKATERS)
      for (let s = 0; s < 30; s += 0.5) {
        const { at } = skaterAt(skater, s);
        expect(onRiver(at.x, at.z, 6), `${skater.scarf} at ${String(s)}`).toBe(true);
        const middle = Math.min(
          ...RIVER_LINE.map((point) => Math.hypot(point.x - at.x, point.z - at.z) / point.width),
        );
        expect(middle, skater.scarf).toBeGreaterThan(0.2);
      }
  });

  it('sits one of them down every lap', () => {
    const falls = SKATERS.filter((skater) => skaterAt(skater, skater.takes * 0.4).down);
    expect(falls).toHaveLength(1);
  });

  it('smokes only where somebody could be home', () => {
    const lit = chimneys(cityDrawing());
    expect(lit.length).toBeGreaterThan(6);
    expect(lit.every((roof) => roof.state !== 'planned')).toBe(true);
  });
});
