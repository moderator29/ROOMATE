import { describe, expect, it } from 'vitest';
import { carriagewayWidth, KERB, ROAD_CLASSES, ROAD_SECTION_OF_DISTRICT } from '@roomate/content';
import { MARKET_ROW_LAYOUT } from '../marketRow.ts';
import { districtRoadNetwork } from './districtNetwork.ts';
import { layoutRoads } from './layout.ts';
import { signalPoles } from './signalPoles.ts';

const network = districtRoadNetwork(MARKET_ROW_LAYOUT);
const layout = layoutRoads(network);

describe('Market Row through the road kit', () => {
  it('fits its section inside the district street, kerb where the old kerb was', () => {
    const id = ROAD_SECTION_OF_DISTRICT[MARKET_ROW_LAYOUT.def.kind];
    const cls = ROAD_CLASSES[id];
    const total = carriagewayWidth(id) + 2 * (KERB.width + cls.verge + cls.pavement);
    expect(total).toBeLessThanOrEqual(MARKET_ROW_LAYOUT.def.grid.streetWidth + 1e-6);
    const kerbFromCentre = carriagewayWidth(id) / 2;
    expect(kerbFromCentre).toBeCloseTo(
      MARKET_ROW_LAYOUT.def.grid.streetWidth / 2 - MARKET_ROW_LAYOUT.def.grid.pavement,
    );
  });

  it('makes a junction of every crossing of two streets', () => {
    const nx = MARKET_ROW_LAYOUT.def.grid.blocksX + 1;
    const nz = MARKET_ROW_LAYOUT.def.grid.blocksZ + 1;
    const runOuts = 2 * (nx + nz);
    expect(network.nodes).toHaveLength(nx * nz + runOuts);
    expect(network.segments).toHaveLength(nx * (nz - 1) + nz * (nx - 1) + runOuts);
  });

  it('signals every interior crossroads, with working heads, and gives way at the edge', () => {
    const nx = MARKET_ROW_LAYOUT.def.grid.blocksX + 1;
    const nz = MARKET_ROW_LAYOUT.def.grid.blocksZ + 1;
    const interior = (nx - 2) * (nz - 2);
    const signalled = network.nodes.filter((n) => n.control === 'signals');
    expect(signalled).toHaveLength(interior);
    expect(signalPoles(layout).length).toBe(8 * interior);
    expect(network.nodes.filter((n) => n.box === true)).toHaveLength(1);
  });

  it('lays out every stretch with a positive length and a zebra in the middle', () => {
    for (const seg of layout.segments) {
      expect(seg.length).toBeGreaterThan(10);
      for (const c of seg.crossings) {
        expect(c.from).toBeGreaterThan(0);
        expect(c.to).toBeLessThan(seg.length);
      }
    }
  });
});
