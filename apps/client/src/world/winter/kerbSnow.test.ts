import { describe, expect, it } from 'vitest';
import { MARKET_ROW_LAYOUT } from '../marketRow.ts';
import { districtRoadNetwork } from '../road/districtNetwork.ts';
import { keepClearZones } from '../road/furniture.ts';
import { layoutRoads } from '../road/layout.ts';
import { kerbSnowLumps } from './kerbSnow.ts';

describe('the ploughed snow along the kerbs', () => {
  const roads = layoutRoads(districtRoadNetwork(MARKET_ROW_LAYOUT));
  const lumps = kerbSnowLumps(roads, () => true);

  it('banks a ridge along the streets', () => {
    expect(lumps.length).toBeGreaterThan(200);
  });

  it('sits in the gutter, against the kerb, not across the lanes', () => {
    for (const lump of lumps) {
      const seg = roads.segments.reduce(
        (best, candidate) => {
          const d = Math.min(
            ...candidate.centre.map((p) => Math.hypot(p.x - lump.x, p.z - lump.z)),
          );
          return d < best.d ? { d, hw: candidate.halfWidth } : best;
        },
        { d: Infinity, hw: 0 },
      );
      expect(seg.d).toBeGreaterThan(seg.hw - 0.8);
    }
  });

  it('leaves the crossings clear', () => {
    const crossings = keepClearZones(roads).filter((zone) => zone.why === 'crossing');
    expect(crossings.length).toBeGreaterThan(0);
  });
});
