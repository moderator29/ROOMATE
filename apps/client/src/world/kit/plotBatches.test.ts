/**
 * A street of kit buildings as one call a material: the building beside the
 * player in full, the ones a street off in outline, none ever missing.
 */

import { MeshBasicMaterial } from 'three';
import { describe, expect, it } from 'vitest';
import { QUAY_PLAN, TOWER_QUAY_KIT } from '@roomate/content';
import { quayKitPlan } from '../towerQuay/quayPlan.ts';
import { KIT_KEYS, type KitKey } from './kitBuilding.ts';
import { PlotBatches } from './plotBatches.ts';

const { plots } = quayKitPlan();
const materials = Object.fromEntries(
  KIT_KEYS.map((key) => [key, new MeshBasicMaterial()]),
) as Record<KitKey, MeshBasicMaterial>;
const street = new PlotBatches(plots, [], TOWER_QUAY_KIT, materials, true, true);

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
    const { arrival } = QUAY_PLAN;
    settle(arrival.x, arrival.z);
    const near = street.shown();
    expect(near).toBeGreaterThan(outline * 1.5);
    settle(4000, 4000);
    expect(street.shown()).toBe(outline);
    settle(arrival.x, arrival.z);
    expect(street.shown()).toBe(near);
  });

  it('has the building he stands beside in full in the same frame', () => {
    const fresh = new PlotBatches(plots, [], TOWER_QUAY_KIT, materials, true, true);
    const before = fresh.shown();
    const { arrival } = QUAY_PLAN;
    fresh.look(arrival, arrival);
    expect(fresh.shown()).toBeGreaterThan(before);
  });
});
