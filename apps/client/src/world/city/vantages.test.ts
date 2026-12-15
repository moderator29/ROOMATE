import { describe, expect, it } from 'vitest';
import { LOOP_ROUTE } from '@roomate/content';
import type { Bounds } from '@roomate/world';
import { MARKET_ROW_LAYOUT, MARKET_ROW_OBSTACLES } from '../marketRow.ts';
import { standingAt } from '../venue/stands.ts';
import { CITY_VANTAGES, VANTAGE_BEHIND, VANTAGE_CLEAR } from './vantages.ts';

/** Ground distance from a point to a box, zero inside it. */
function toBox(x: number, z: number, box: Bounds): number {
  return Math.hypot(
    Math.max(box.minX - x, 0, x - box.maxX),
    Math.max(box.minZ - z, 0, z - box.maxZ),
  );
}

/** The nearest furniture, obstacle or kerb board to a point. */
function nearest(x: number, z: number): number {
  let near = Infinity;
  for (const box of MARKET_ROW_OBSTACLES.boxes) near = Math.min(near, toBox(x, z, box));
  for (const stop of LOOP_ROUTE.stops) near = Math.min(near, Math.hypot(stop.x - x, stop.z - z));
  for (const item of MARKET_ROW_LAYOUT.dressing) {
    near = Math.min(near, Math.hypot(item.x - x, item.z - z));
  }
  return near;
}

describe('the city proof-pack vantages', () => {
  it.each(CITY_VANTAGES)('$name stands on the Row', (vantage) => {
    const stand = standingAt(MARKET_ROW_LAYOUT, vantage.at);
    expect(stand?.place).toBe(MARKET_ROW_LAYOUT.def.id);
  });

  it.each(CITY_VANTAGES)('$name keeps furniture two metres off the frame', (vantage) => {
    const stand = standingAt(MARKET_ROW_LAYOUT, vantage.at);
    if (stand === null) throw new Error(`no stand ${vantage.at}`);
    const bearing = (vantage.face * Math.PI) / 180;
    const fx = Math.sin(bearing);
    const fz = Math.cos(bearing);
    for (let back = 0; back <= VANTAGE_BEHIND; back += 0.4) {
      const x = stand.landing.x - fx * back;
      const z = stand.landing.z - fz * back;
      expect(nearest(x, z)).toBeGreaterThanOrEqual(VANTAGE_CLEAR);
    }
  });
});
