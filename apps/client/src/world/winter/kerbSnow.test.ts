import type { WebGLProgramParametersWithUniforms } from 'three';
import { addSnowGrain } from './snowGrain.ts';
import { describe, expect, it } from 'vitest';
import { KERB, KERB_SNOW } from '@roomate/content';
import { MARKET_ROW_LAYOUT } from '../marketRow.ts';
import { districtRoadNetwork } from '../road/districtNetwork.ts';
import { layoutRoads } from '../road/layout.ts';
import { bankProfile, bankStretches, kerbBankGeometry } from './kerbSnow.ts';
import { snowNoise } from './snowNoise.ts';

describe('the ploughed snow along the kerbs', () => {
  const roads = layoutRoads(districtRoadNetwork(MARKET_ROW_LAYOUT));
  const stretches = bankStretches(roads, () => true);
  const { bank, slush } = kerbBankGeometry(roads, stretches);

  it('banks snow along most of the streets', () => {
    const metres = stretches.reduce((sum, s) => sum + s.to - s.from, 0);
    expect(stretches.length).toBeGreaterThan(40);
    expect(metres).toBeGreaterThan(1500);
  });

  it('leaves every dropped kerb clear, so crossings and driveways stay open', () => {
    const runs = new Map(roads.kerbs.map((run) => [run.id, run]));
    for (const stretch of stretches) {
      const run = runs.get(stretch.runId);
      for (const drop of run?.drops ?? []) {
        const overlap = Math.min(stretch.to, drop.to) - Math.max(stretch.from, drop.from);
        expect(overlap).toBeLessThanOrEqual(0);
      }
    }
  });

  it('is heaps and dips, not a pipe: the crest wanders along the kerb', () => {
    const heights: number[] = [];
    for (let s = 0; s < 60; s += 0.3) heights.push(bankProfile(3.1, s).height);
    const low = Math.min(...heights);
    const high = Math.max(...heights);
    expect(high).toBeGreaterThan(KERB_SNOW.bank.heightM * 1.2);
    expect(low).toBeLessThan(KERB_SNOW.bank.heightM * 0.45);
  });

  it('stands no higher than a knee and stays out of the lanes', () => {
    bank.computeBoundingBox();
    expect(bank.boundingBox?.max.y ?? 0).toBeLessThan(1.1);
    expect(bank.boundingBox?.min.y ?? -1).toBeGreaterThan(-0.05);
    expect(bank.boundingBox?.max.y ?? 0).toBeGreaterThan(KERB.height);
  });

  it('lays a wet slush strip on the road, fading out to a ragged edge', () => {
    const colour = slush.getAttribute('color');
    expect(colour.itemSize).toBe(4);
    expect(colour.getW(0)).toBeGreaterThan(0.5);
    expect(colour.getW(1)).toBe(0);
  });

  it('noise is the same every call', () => {
    expect(snowNoise(1.3, 2.7, 0.4, 5)).toBe(snowNoise(1.3, 2.7, 0.4, 5));
  });
});

describe("the snow's glints", () => {
  it('are round, smaller than the space between them, and gone before the lens can show their size', () => {
    const { everyM, radiusM, clearM, fullM } = KERB_SNOW.grain;
    expect(radiusM * 2).toBeLessThan(everyM / 2);
    expect(clearM).toBeGreaterThanOrEqual(1.5);
    expect(fullM).toBeGreaterThanOrEqual(3);
    const shader = {
      vertexShader: '',
      fragmentShader: '#include <emissivemap_fragment>',
    } as WebGLProgramParametersWithUniforms;
    addSnowGrain(shader);
    /* A crystal's own light is always cut to its speck: whole cells lit read as squares of paper. */
    expect(shader.fragmentShader).toMatch(/length\( fract\( cell \) - 0\.5 \)/);
    expect(shader.fragmentShader).toMatch(/crystal \) \* speck/);
  });
});
