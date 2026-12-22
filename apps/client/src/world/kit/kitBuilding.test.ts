import { describe, expect, it, vi } from 'vitest';
import { Box3, Vector3 } from 'three';
import { DISTRICT_KITS, KERB, MARKET_ROW_KIT } from '@roomate/content';
import { HOME_ON_STREET, MARKET_ROW_LAYOUT } from '../marketRowLayout.ts';
import {
  addKitBuilding,
  KIT_KEYS,
  kitBatches,
  kitPlotHeight,
  kitRoomLevels,
  type KitPlot,
} from './kitBuilding.ts';
import { addKitCounter, KIT_COUNTER } from './kitCounter.ts';
import { MARKET_ROW_REBUILT, marketRowKitPlan } from './marketRowKit.ts';
import { BANNERS_FROM_SLOT, SIGN_SLOTS } from './kitTextures.ts';

const plan = marketRowKitPlan(MARKET_ROW_LAYOUT);

function built(plot: KitPlot, full: boolean): { triangles: number; box: Box3 } {
  const batches = kitBatches();
  addKitBuilding(batches, plot, MARKET_ROW_KIT, full);
  const box = new Box3();
  let triangles = 0;
  for (const key of KIT_KEYS) {
    const geometry = batches[key].build();
    if (geometry === null) continue;
    const position = geometry.getAttribute('position');
    for (let i = 0; i < position.count * 3; i++) {
      expect(Number.isFinite(position.array[i])).toBe(true);
    }
    triangles += position.count / 3;
    /* Light lying on the pavement is not the building. */
    if (key === 'spill') continue;
    geometry.computeBoundingBox();
    if (geometry.boundingBox !== null) box.union(geometry.boundingBox);
  }
  return { triangles, box };
}

describe('the district kit on Market Row', () => {
  /* Every building in full detail, on a machine that may be busy. */
  vi.setConfig({ testTimeout: 30_000 });

  it('rebuilds every building it claims, on its own footprint', () => {
    expect(plan.plots.map((plot) => plot.id).sort()).toEqual([...MARKET_ROW_REBUILT].sort());
    for (const plot of plan.plots) {
      const record = MARKET_ROW_LAYOUT.buildings.find((building) => building.id === plot.id);
      expect(record).toBeDefined();
      if (record === undefined) continue;
      const { box } = built(plot, true);
      /* Awnings, hoods and steps reach over the pavement; the walls do not leave the lot. */
      const reach = 1.7;
      expect(box.min.x).toBeGreaterThan(record.x - record.width / 2 - reach);
      expect(box.max.x).toBeLessThan(record.x + record.width / 2 + reach);
      expect(box.min.z).toBeGreaterThan(record.z - record.depth / 2 - reach);
      expect(box.max.z).toBeLessThan(record.z + record.depth / 2 + reach);
      expect(box.min.y).toBeGreaterThan(-0.001);
      expect(box.max.y).toBeLessThan(kitPlotHeight(plot) + 2.6);
    }
  });

  it('faces every front at its own door', () => {
    for (const plot of plan.plots) {
      const record = MARKET_ROW_LAYOUT.buildings.find((building) => building.id === plot.id);
      if (record === undefined) continue;
      const toDoor = { x: record.entrance.x - record.x, z: record.entrance.z - record.z };
      const facing = { x: Math.sin(plot.out), z: Math.cos(plot.out) };
      expect(toDoor.x * facing.x + toDoor.z * facing.z).toBeGreaterThan(0);
    }
  });

  it('keeps a building inside its share of the triangle budget, and far cheaper at a distance', () => {
    for (const plot of plan.plots) {
      const near = built(plot, true).triangles;
      const far = built(plot, false).triangles;
      expect(near).toBeLessThan(14_000);
      expect(far).toBeLessThan(near * 0.35);
    }
  });

  it('throws light from Number 14’s lit windows onto the pavement, on top of the paving and short of the kerb', () => {
    const home = HOME_ON_STREET;
    const plot = plan.plots.find(({ id }) => id === home?.id);
    if (home === null || plot === undefined) throw new Error('nobody lives here');
    const batches = kitBatches();
    addKitBuilding(batches, plot, MARKET_ROW_KIT, true);
    const spill = batches.spill.build();
    const position = spill?.getAttribute('position');
    if (position === undefined) throw new Error('every window on the street is dark');
    expect(position.count / 3).toBeGreaterThan(30);
    for (let i = 0; i < position.count; i += 1) {
      expect(position.getY(i)).toBeGreaterThan(KERB.height);
      expect(position.getY(i)).toBeLessThan(KERB.height + 0.03);
      expect(position.getZ(i)).toBeLessThan(19.45);
      expect(position.getZ(i)).toBeGreaterThan(home.z);
    }
  });

  it('names every board once and fits them on one sheet', () => {
    const names = plan.signs.map((sign) => sign.name);
    expect(new Set(names).size).toBe(names.length);
    expect(names.length).toBeLessThanOrEqual(SIGN_SLOTS);
    for (const name of names) expect(name.length).toBeGreaterThan(2);
  });

  it('draws a counter for each rebuilt shop that trades from the pavement, cut for a raccoon', () => {
    expect(plan.counters.length).toBe(plan.counterPlaces.size);
    expect(plan.counters.length).toBeGreaterThan(0);
    /* A keeper 1.31 m tall shows chest and arms over it; a customer reaches across. */
    expect(KIT_COUNTER.top).toBeGreaterThan(0.6);
    expect(KIT_COUNTER.top).toBeLessThan(0.9);
    const batches = kitBatches();
    for (const counter of plan.counters) addKitCounter(batches, counter);
    expect(batches.trim.size).toBeGreaterThan(10);
  });
});

describe('every district kit', () => {
  it('has styles that can be built and a budget', () => {
    for (const kit of DISTRICT_KITS) {
      expect(kit.styles.length).toBeGreaterThanOrEqual(2);
      expect(kit.line.split(' ').length).toBeLessThanOrEqual(12);
      expect(kit.budget.drawCalls).toBeLessThanOrEqual(150);
      expect(kit.budget.triangles).toBeLessThanOrEqual(300_000);
      for (const style of kit.styles) {
        expect(style.windowSize.height).toBeLessThan(style.storey);
        expect(style.reveal).toBeGreaterThan(0.1);
        const plot: KitPlot = {
          id: `${kit.id}-${style.id}`,
          x: 0,
          z: 0,
          width: 12,
          depth: 10,
          out: Math.PI / 2,
          storeys: 4,
          style,
          seed: 17,
          shop: { name: 'Test', signSlot: 0, display: 0, ground: '#22413b', ink: '#f1e3c4' },
          doorX: 0,
          flanks: { left: true, right: false, back: true },
        };
        const batches = kitBatches();
        addKitBuilding(batches, plot, kit, true);
        expect(batches[style.finish].size).toBeGreaterThan(10);
        expect(batches.panes.size).toBeGreaterThan(6);
      }
    }
  });

  it('hangs a banner off every shop, clear of heads, of the awning and of the name boards', () => {
    const shops = plan.plots.flatMap((plot) => (plot.shop === null ? [] : [plot.shop]));
    expect(shops.every((shop) => shop.banner !== undefined)).toBe(true);
    expect(new Set(shops.map((shop) => shop.banner?.slot)).size).toBe(shops.length);
    /* The sheet's last rows are the banners': no board may be painted under them. */
    expect(plan.signs.length).toBeLessThanOrEqual(BANNERS_FROM_SLOT);
    for (const banner of plan.banners) {
      expect(banner.words.length).toBeLessThanOrEqual(4);
      for (const word of banner.words) expect(word.length).toBeLessThanOrEqual(8);
    }
  });

  it('keeps a shop across the road under two fifths of the stock it shows up close', () => {
    let near = 0;
    let far = 0;
    for (const plot of plan.plots) {
      const levels = kitRoomLevels(plot);
      if (levels === null) continue;
      near += (levels.near.index?.count ?? 0) / 3;
      far += (levels.far.index?.count ?? 0) / 3;
      levels.near.computeBoundingBox();
      levels.far.computeBoundingBox();
      const apart = levels.near.boundingBox?.min.distanceTo(
        levels.far.boundingBox?.min ?? new Vector3(Infinity),
      );
      expect(apart).toBeLessThan(0.05);
    }
    expect(near).toBeGreaterThan(0);
    expect(far).toBeLessThan(near * 0.4);
  });
});
