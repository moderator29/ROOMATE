import { describe, expect, it } from 'vitest';
import { QUAY_PLAN, TOWER_QUAY_PLOTS } from '../districts/kit/towerQuay.js';
import { RIVER_LINE, onRiver } from './river.js';
import { districtPlot } from './riverside-layout.js';

const QUAY = districtPlot('tower-quay')?.centre ?? { x: 0, z: 0 };

describe('the river', () => {
  it('runs where a player at the quay rail sees it: north of the quay, wall to far bank', () => {
    const middle = (QUAY_PLAN.quay.edgeZ + QUAY_PLAN.river.toZ) / 2;
    for (let x = QUAY_PLAN.bounds.minX + 60; x <= QUAY_PLAN.bounds.maxX; x += 20) {
      expect(onRiver(QUAY.x + x, QUAY.z + middle), `x ${String(x)}`).toBe(true);
      expect(onRiver(QUAY.x + x, QUAY.z + QUAY_PLAN.quay.edgeZ - 6), `x ${String(x)}`).toBe(true);
      expect(onRiver(QUAY.x + x, QUAY.z + QUAY_PLAN.quay.fromZ), `x ${String(x)}`).toBe(false);
    }
  });

  it('runs through no building of Tower Quay, nor Market Row, nor the airport', () => {
    for (const plot of TOWER_QUAY_PLOTS)
      for (const sx of [-0.5, 0, 0.5])
        for (const sz of [-0.5, 0, 0.5])
          expect(
            onRiver(QUAY.x + plot.x + plot.width * sx, QUAY.z + plot.z + plot.depth * sz),
            plot.id,
          ).toBe(false);
    for (const id of ['market-row', 'airport-edge']) {
      const plot = districtPlot(id);
      expect(plot).toBeDefined();
      if (plot === undefined) continue;
      for (const sx of [-0.5, 0, 0.5])
        for (const sz of [-0.5, 0, 0.5])
          expect(
            onRiver(plot.centre.x + plot.size.width * sx, plot.centre.z + plot.size.depth * sz),
            id,
          ).toBe(false);
    }
  });

  it('is one unbroken line, with no sudden corner', () => {
    for (let k = 1; k + 1 < RIVER_LINE.length; k += 1) {
      const a = RIVER_LINE[k - 1];
      const b = RIVER_LINE[k];
      const c = RIVER_LINE[k + 1];
      if (a === undefined || b === undefined || c === undefined) continue;
      expect(Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThan(30);
      const turn = Math.atan2(c.x - b.x, c.z - b.z) - Math.atan2(b.x - a.x, b.z - a.z);
      expect(Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn)))).toBeLessThan(0.75);
    }
  });
});
