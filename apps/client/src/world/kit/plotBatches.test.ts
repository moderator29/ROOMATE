/**
 * A street of kit buildings as one call a material: the building beside the
 * player in full, the ones a street off in outline, none ever missing.
 */

import { MeshBasicMaterial } from 'three';
import { describe, expect, it } from 'vitest';
import { MARKET_ROW_KIT, ROW_ARRIVAL } from '@roomate/content';
import { MARKET_ROW_KIT_PLAN } from '../marketRow.ts';
import { KIT_KEYS, type KitKey } from './kitBuilding.ts';
import { PlotBatches } from './plotBatches.ts';

const { plots, counters } = MARKET_ROW_KIT_PLAN;
const materials = Object.fromEntries(
  KIT_KEYS.map((key) => [key, new MeshBasicMaterial()]),
) as Record<KitKey, MeshBasicMaterial>;
const street = new PlotBatches(plots, counters, MARKET_ROW_KIT, materials, true, true);

const settle = (x: number, z: number): void => {
  for (let frame = 0; frame <= plots.length; frame += 1) street.look({ x, z }, { x, z });
};

describe('a street of kit buildings', () => {
  it('stands in outline before anybody is near it, in one call a material', () => {
    expect(street.shown()).toBeGreaterThan(plots.length * 100);
    expect(street.shown()).toBeLessThan(20_000);
    expect(street.calls).toBeLessThanOrEqual(KIT_KEYS.length);
  });

  it('builds what he walks up to, puts it back behind him, and is the same when he returns', () => {
    const outline = street.shown();
    settle(ROW_ARRIVAL.x, ROW_ARRIVAL.z);
    const near = street.shown();
    expect(near).toBeGreaterThan(outline * 1.5);
    settle(4000, 4000);
    expect(street.shown()).toBe(outline);
    settle(ROW_ARRIVAL.x, ROW_ARRIVAL.z);
    expect(street.shown()).toBe(near);
  });

  it('has the building he stands beside in full in the same frame', () => {
    const fresh = new PlotBatches(plots, counters, MARKET_ROW_KIT, materials, true, true);
    const before = fresh.shown();
    fresh.look(ROW_ARRIVAL, ROW_ARRIVAL);
    expect(fresh.shown()).toBeGreaterThan(before);
  });

  it('stands in full from the start where nobody moves between levels', () => {
    const still = new PlotBatches(plots, counters, MARKET_ROW_KIT, materials, true, false);
    const shown = still.shown();
    still.look(undefined, { x: 4000, z: 4000 });
    expect(still.shown()).toBe(shown);
    settle(4000, 4000);
    expect(shown).toBeGreaterThan(street.shown() * 2);
  });
});
