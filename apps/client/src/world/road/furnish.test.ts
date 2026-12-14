import { describe, expect, it } from 'vitest';
import { STREET_KIT } from '@roomate/content';
import { distance } from './geometry2d.ts';
import { streetPieces } from './furnish.ts';
import { keepClearZones } from './furniture.ts';
import { harnessScene, type RoadView } from './harness/scenes.ts';
import { layoutRoads } from './layout.ts';
import { MARKET_ROW_LAYOUT } from '../marketRow.ts';
import { districtRoadNetwork } from './districtNetwork.ts';

const views: readonly RoadView[] = ['junction', 'crossing', 'residential', 'estate'];

describe('the street kit, placed by rule', () => {
  for (const view of views) {
    const layout = layoutRoads(harnessScene(view).network);
    const pieces = streetPieces(layout);

    it(`${view}: no two pieces stand on top of each other`, () => {
      for (let i = 0; i < pieces.length; i += 1) {
        for (let j = i + 1; j < pieces.length; j += 1) {
          const a = pieces[i];
          const b = pieces[j];
          if (a && b) expect(distance(a.at, b.at), `${a.id} and ${b.id}`).toBeGreaterThan(0.6);
        }
      }
    });

    it(`${view}: only crossing hardware stands at a crossing`, () => {
      const zones = keepClearZones(layout).filter((z) => z.why === 'crossing');
      for (const p of pieces) {
        if (p.kind === 'bollard' || p.id.includes('-x')) continue;
        for (const z of zones.filter((zz) => zz.segmentId === p.segmentId)) {
          expect(p.alongS >= z.from && p.alongS <= z.to, p.id).toBe(false);
        }
      }
    });
  }

  it('puts two bollards either side of every crossing on both kerbs', () => {
    const layout = layoutRoads(harnessScene('junction').network);
    const pieces = streetPieces(layout);
    const crossings = layout.segments.reduce((t, s) => t + s.crossings.length, 0);
    expect(pieces.filter((p) => p.kind === 'bollard')).toHaveLength(crossings * 4);
  });

  it('gives every bench its bin, beside it on the line', () => {
    const pieces = streetPieces(layoutRoads(harnessScene('junction').network));
    for (const bench of pieces.filter((p) => p.kind === 'bench')) {
      const bin = pieces.find((p) => p.id === bench.id.replace('-bench', '-bin'));
      expect(bin).toBeDefined();
      if (bin) expect(distance(bin.at, bench.at)).toBeCloseTo(STREET_KIT.binBesideBench, 5);
    }
  });

  it('furnishes Market Row: trees, benches, signs and bollards, no old scattered pieces', () => {
    const pieces = streetPieces(layoutRoads(districtRoadNetwork(MARKET_ROW_LAYOUT)));
    for (const kind of ['tree', 'bench', 'sign', 'bollard', 'bin'] as const) {
      expect(pieces.some((p) => p.kind === kind)).toBe(true);
    }
    expect(MARKET_ROW_LAYOUT.dressing.every((d) => d.kind === 'car' || d.kind === 'stall')).toBe(
      true,
    );
  });
});
