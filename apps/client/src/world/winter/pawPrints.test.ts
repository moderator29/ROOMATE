import { describe, expect, it } from 'vitest';
import { marketRowObstacles } from '../marketRowSolid.ts';
import { pawPrintGeometry, rowTrails, trail } from './pawPrints.ts';

describe('paw prints in the snow', () => {
  it('step left and right along the way walked, a stride apart', () => {
    const prints = trail(
      [
        [0, 0],
        [0, 4],
      ],
      1,
    );
    expect(prints.length).toBeGreaterThan(10);
    prints.forEach((print, i) => {
      expect(Math.sign(print.x)).toBe(i % 2 === 0 ? 1 : -1);
      expect(Math.cos(print.facing)).toBeGreaterThan(0.9);
    });
  });

  it('stay on the pavement and out of the walls and the lockers they walked into', () => {
    const boxes = marketRowObstacles().boxes;
    for (const { x, z } of rowTrails()) {
      expect(z).toBeLessThan(19.4);
      const inside = boxes.some(
        (b) => x > b.minX && x < b.maxX && z > b.minZ + 0.3 && z < b.maxZ - 0.35,
      );
      expect(inside, `${x.toFixed(2)}, ${z.toFixed(2)}`).toBe(false);
    }
  });

  it('cost one small mesh', () => {
    const geometry = pawPrintGeometry(rowTrails(), 0.15);
    expect((geometry.index?.count ?? 0) / 3).toBeLessThan(6000);
  });
});
