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

  it('face the sky, so they are drawn once and not from both sides', () => {
    const geometry = pawPrintGeometry(rowTrails(), 0.15);
    const at = geometry.getAttribute('position');
    const index = geometry.index;
    if (index === null) throw new Error('no index');
    for (let i = 0; i < index.count; i += 3) {
      const [a, b, c] = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      const up =
        (at.getZ(b) - at.getZ(a)) * (at.getX(c) - at.getX(a)) -
        (at.getX(b) - at.getX(a)) * (at.getZ(c) - at.getZ(a));
      expect(up).toBeGreaterThan(0);
    }
  });
});
