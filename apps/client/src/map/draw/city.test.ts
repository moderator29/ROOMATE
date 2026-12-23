/**
 * The map may not lie. Every building, road, name and station it draws is
 * either somewhere a player can go today, or is marked as not open.
 */

import { closedWords } from '../closed.ts';
import { districtEntry } from '../entry.ts';
import { describe, expect, it } from 'vitest';
import {
  RIVERSIDE_BOUNDS,
  RIVERSIDE_DISTRICTS,
  TAILWAY_LINES,
  TOWER_QUAY_PLOTS,
} from '@roomate/content';
import { MARKET_ROW_LAYOUT } from '../../world/marketRowLayout.ts';
import { REGISTRY, recordOf } from '../registry.ts';
import { reachable } from '../travelWorld.ts';
import { cityDrawing } from './city.ts';
import { KIT_DISTRICTS } from './kitDistricts.ts';
import { AVENUES } from './roads.ts';

const drawing = cityDrawing();

describe('the city drawing', () => {
  it('is built once', () => {
    expect(cityDrawing()).toBe(drawing);
  });

  it('draws every district of the plan, in the state the world gives it', () => {
    for (const plot of RIVERSIDE_DISTRICTS) {
      const drawn = drawing.districts.find((district) => district.id === plot.id);
      expect(drawn, plot.id).toBeDefined();
      const open =
        districtEntry(plot.id) !== 'shut' && closedWords(`mainland/riverside/${plot.id}`) === null;
      expect(drawn?.state, plot.id).toBe(open ? 'open' : 'planned');
    }
  });

  it('draws every building the built districts stand on, and invents none there', () => {
    const inKit = drawing.solids.filter((solid) =>
      KIT_DISTRICTS.some((entry) => entry.id === solid.district),
    );
    const ids = new Set(inKit.map((solid) => solid.id));
    for (const building of MARKET_ROW_LAYOUT.buildings)
      expect(ids.has(`market-row/${building.id}`), building.id).toBe(true);
    for (const plot of TOWER_QUAY_PLOTS)
      expect(ids.has(`tower-quay/${plot.id}`), plot.id).toBe(true);
    for (const solid of inKit)
      expect(solid.state === 'open', solid.id).toBe(
        drawing.districts.find((district) => district.id === solid.district)?.state === 'open' ||
          (solid.place !== null && recordOf(solid.place)?.stage === 'open'),
      );
  });

  it('only calls a building open when it is in an open district or is an open place', () => {
    const openDistricts = new Set(
      drawing.districts.filter((district) => district.state === 'open').map((d) => d.id),
    );
    for (const solid of drawing.solids) {
      if (solid.state !== 'open' || openDistricts.has(solid.district ?? '')) continue;
      expect(solid.place, solid.id).not.toBeNull();
      expect(reachable(solid.place ?? ''), solid.id).toBe(true);
    }
  });

  it('never gives a sketch a place, and keeps it inside its own plot', () => {
    for (const solid of drawing.solids.filter((entry) => entry.state === 'planned')) {
      expect(solid.place, solid.id).toBeNull();
      if (!solid.id.includes('/sketch-')) continue;
      const plot = RIVERSIDE_DISTRICTS.find((entry) => entry.id === solid.district);
      expect(Math.abs(solid.x - (plot?.centre.x ?? 0))).toBeLessThan((plot?.size.width ?? 0) / 2);
      expect(Math.abs(solid.z - (plot?.centre.z ?? 0))).toBeLessThan((plot?.size.depth ?? 0) / 2);
    }
  });

  it('draws a building or its ground wherever an open place can be travelled to', () => {
    const open = REGISTRY.records.filter(
      (record) =>
        record.source === 'place' &&
        record.stage === 'open' &&
        record.kind !== 'district' &&
        record.city === 'mainland/riverside',
    );
    expect(open.length).toBeGreaterThan(20);
    for (const record of open) {
      const gaps = drawing.solids
        .filter((solid) => solid.state === 'open')
        .map((solid) =>
          Math.hypot(
            Math.max(0, Math.abs(solid.x - record.point.x) - solid.width / 2),
            Math.max(0, Math.abs(solid.z - record.point.z) - solid.depth / 2),
          ),
        );
      const near = Math.min(...gaps);
      expect(near, `${record.name} has nothing drawn within 25 m`).toBeLessThan(25);
      expect(reachable(record.place), record.name).toBe(true);
    }
  });

  it('gives scenery no name and nothing to press', () => {
    for (const area of drawing.areas.filter((entry) => entry.state === 'scenery'))
      expect(area.district).toBeNull();
  });

  it('runs every avenue between stops its own bus line calls at', () => {
    for (const avenue of AVENUES) {
      const line = TAILWAY_LINES.find((entry) => entry.id === avenue.bus);
      for (const stop of avenue.joins) expect(line?.stops, avenue.id).toContain(stop);
    }
  });

  it('gives the Old Lanes a road of their own to the ring, as the others have', () => {
    const straight = AVENUES.filter(({ joins }) => joins.some((stop) => stop === 'central-bus'))
      .flatMap(({ joins }) => joins)
      .filter((stop) => stop !== 'central-bus');
    expect(straight).toEqual(
      expect.arrayContaining(['tower-quay', 'hillcrest', 'harbour', 'old-lanes']),
    );
  });

  it('only says a road can be driven inside a built district', () => {
    for (const road of drawing.roads.filter((entry) => entry.drivable))
      expect(KIT_DISTRICTS.map((entry) => entry.id)).toContain(road.district);
  });

  it('keeps every shape on the city plan', () => {
    const { width, depth } = RIVERSIDE_BOUNDS;
    for (const solid of drawing.solids) {
      expect(Number.isFinite(solid.x + solid.z + solid.height), solid.id).toBe(true);
      expect(Math.abs(solid.x), solid.id).toBeLessThan(width / 2);
      expect(Math.abs(solid.z), solid.id).toBeLessThan(depth / 2);
    }
  });
});

describe('a building and its pin', () => {
  it('stand together on Market Row, wherever the layout moves them', () => {
    const { solids } = cityDrawing();
    const places = ['block-b/market-hall', 'block-g/long-room', 'block-d/green-crate'];
    for (const id of places) {
      const record = REGISTRY.byId.get(`mainland/riverside/market-row/${id}`);
      const walls = solids.filter((solid) => solid.place === record?.place);
      const door = record?.door ?? null;
      expect(walls.length, id).toBeGreaterThan(0);
      if (door === null) throw new Error(`${id} has no door`);
      const off = Math.min(
        ...walls.map((b) =>
          Math.hypot(
            Math.max(0, Math.abs(door.x - b.x) - Math.max(b.width, b.depth) / 2),
            Math.max(0, Math.abs(door.z - b.z) - Math.max(b.width, b.depth) / 2),
          ),
        ),
      );
      expect(off, id).toBeLessThan(3);
    }
  });
});
