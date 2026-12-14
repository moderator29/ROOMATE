import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  DISTRICT_GAP_M,
  RING_ROAD,
  RIVERSIDE_BOUNDS,
  RIVERSIDE_CENTRAL_SITE,
  RIVERSIDE_DISTRICTS,
  districtPlot,
  type DistrictPlot,
} from './riverside-layout.js';
import { SEED_PLACES, SEED_CITY } from './places.js';
import { DESTINATIONS } from '../destinations.js';
import { TAILWAY_DISTRICTS, TAILWAY_STOPS } from '../rail/network.js';

interface Box {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

function box(plot: DistrictPlot): Box {
  return {
    minX: plot.centre.x - plot.size.width / 2,
    maxX: plot.centre.x + plot.size.width / 2,
    minZ: plot.centre.z - plot.size.depth / 2,
    maxZ: plot.centre.z + plot.size.depth / 2,
  };
}

function inside(plot: DistrictPlot, at: { readonly x: number; readonly z: number }): boolean {
  const b = box(plot);
  return at.x >= b.minX && at.x <= b.maxX && at.z >= b.minZ && at.z <= b.maxZ;
}

/** Saltmere is the next city, not a district of this one. */
const NOT_YET_MOVED = new Set(['saltmere']);

/** The Tailway's district ids where they differ from the layout's. */
const RAIL_ALIAS: Readonly<Record<string, string>> = { airport: 'airport-edge' };
const plotOf = (id: string): DistrictPlot | undefined => districtPlot(RAIL_ALIAS[id] ?? id);

describe('the layout of Riverside', () => {
  it('keeps every district inside the city', () => {
    for (const plot of RIVERSIDE_DISTRICTS) {
      const b = box(plot);
      expect(Math.abs(b.minX), plot.id).toBeLessThanOrEqual(RIVERSIDE_BOUNDS.width / 2);
      expect(Math.abs(b.maxX), plot.id).toBeLessThanOrEqual(RIVERSIDE_BOUNDS.width / 2);
      expect(Math.abs(b.minZ), plot.id).toBeLessThanOrEqual(RIVERSIDE_BOUNDS.depth / 2);
      expect(Math.abs(b.maxZ), plot.id).toBeLessThanOrEqual(RIVERSIDE_BOUNDS.depth / 2);
    }
  });

  it('leaves a gap between every two districts', () => {
    for (const [i, a] of RIVERSIDE_DISTRICTS.entries()) {
      for (const b of RIVERSIDE_DISTRICTS.slice(i + 1)) {
        const p = box(a);
        const q = box(b);
        const apart =
          p.maxX + DISTRICT_GAP_M <= q.minX ||
          q.maxX + DISTRICT_GAP_M <= p.minX ||
          p.maxZ + DISTRICT_GAP_M <= q.minZ ||
          q.maxZ + DISTRICT_GAP_M <= p.minZ;
        expect(apart, `${a.id} and ${b.id} overlap`).toBe(true);
      }
    }
  });

  it('runs the Ring Road clear of Market Row and through the hub', () => {
    const row = box(districtPlot('market-row') as DistrictPlot);
    expect(RING_ROAD.radiusX - RING_ROAD.carriagewayM).toBeGreaterThan(row.maxX);
    expect(RING_ROAD.radiusZ - RING_ROAD.carriagewayM).toBeGreaterThan(row.maxZ);
    const hub = districtPlot('ring-road') as DistrictPlot;
    expect(inside(hub, { x: RING_ROAD.centre.x + RING_ROAD.radiusX, z: 0 })).toBe(true);
    expect(inside(hub, RIVERSIDE_CENTRAL_SITE)).toBe(true);
  });

  it('names a reference frame that exists for every district', () => {
    for (const plot of RIVERSIDE_DISTRICTS) {
      expect(plot.references.length, plot.id).toBeGreaterThan(0);
      for (const ref of plot.references) {
        const file = new URL(`../../../../docs/refs/benchmark/${ref}`, import.meta.url);
        expect(existsSync(file), `${plot.id}: ${ref}`).toBe(true);
      }
    }
  });

  it('puts each district on the map where the layout says, and lists it', () => {
    for (const plot of RIVERSIDE_DISTRICTS) {
      const place = SEED_PLACES.find((p) => p.id === `${SEED_CITY}/${plot.id}`);
      expect(place, plot.id).toBeDefined();
      expect(place?.position.x).toBe(plot.centre.x);
      expect(place?.position.z).toBe(plot.centre.z);
      expect(place?.size).toEqual(plot.size);
      expect(place?.status).toBe(plot.status);
      expect(DESTINATIONS.some((d) => d.place === place?.id)).toBe(true);
    }
  });

  it('holds the Tailway to the layout: every district centre and stop inside its plot', () => {
    for (const district of TAILWAY_DISTRICTS) {
      if (NOT_YET_MOVED.has(district.id)) continue;
      const plot = plotOf(district.id);
      expect(plot, `${district.id} is not a district of the layout`).toBeDefined();
      if (plot === undefined) continue;
      expect(inside(plot, district.centre), `${district.id} centre`).toBe(true);
    }
    for (const stop of TAILWAY_STOPS) {
      if (NOT_YET_MOVED.has(stop.district)) continue;
      const plot = plotOf(stop.district);
      if (plot === undefined) continue;
      expect(inside(plot, stop.at), `${stop.id} stands outside ${stop.district}`).toBe(true);
    }
  });
});
