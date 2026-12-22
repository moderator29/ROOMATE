import type { WebGLProgramParametersWithUniforms } from 'three';
import { addSnowGrain } from './snowGrain.ts';
import { describe, expect, it } from 'vitest';
import { KERB, KERB_SNOW } from '@roomate/content';
import { MARKET_ROW_LAYOUT } from '../marketRow.ts';
import { districtRoadNetwork } from '../road/districtNetwork.ts';
import { cumulative, p2, sampleAt } from '../road/geometry2d.ts';
import { layoutRoads } from '../road/layout.ts';
import { gapOpens, kerbGaps } from './kerbGaps.ts';
import { bankProfile, bankStretches, kerbBankGeometry } from './kerbSnow.ts';
import { snowNoise } from './snowNoise.ts';

describe('the ploughed snow along the kerbs', () => {
  const roads = layoutRoads(districtRoadNetwork(MARKET_ROW_LAYOUT));
  const gaps = kerbGaps(MARKET_ROW_LAYOUT);
  const stretches = bankStretches(roads, () => true, gaps);
  const { bank, slush, skin } = kerbBankGeometry(roads, stretches);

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

  it('is dug through opposite every street door and beside every parked car', () => {
    const position = bank.getAttribute('position');
    const opened = new Set<string>();
    const blocked: string[] = [];
    for (const run of roads.kerbs) {
      if (run.island || run.centre !== null) continue;
      const cum = cumulative(run.points);
      const long = run.s.at(-1) ?? 0;
      for (let s = 0; s < long; s += 0.4) {
        const { at, dir } = sampleAt(run.points, cum, s);
        const out =
          run.outward[
            Math.max(
              1,
              cum.findIndex((c) => c >= s),
            )
          ] ?? p2(0, 1);
        for (const gap of gaps) {
          if (!gapOpens(gap, at, dir, out)) continue;
          opened.add(gap.id);
          const banked = stretches.some((x) => x.runId === run.id && s > x.from && s < x.to);
          if (banked) blocked.push(`${gap.id} on ${run.id}`);
        }
      }
    }
    expect(position.count).toBeGreaterThan(0);
    expect(blocked).toEqual([]);
    const shut = gaps.filter((gap) => !opened.has(gap.id)).map((gap) => gap.id);
    /* The Long Night stands in the middle of the square: its door opens on paving, not a street. */
    expect(shut).toEqual(['door:the-long-night']);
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

  it('faces the sky on both sides of every street, with no sliver of it standing up', () => {
    for (const geometry of [bank, slush]) {
      const normals = geometry.getAttribute('normal');
      let down = 0;
      const count = geometry === bank ? skin : normals.count;
      for (let i = 0; i < count; i += 1) if (normals.getY(i) < -0.05) down += 1;
      expect(down).toBe(0);
    }
  });

  it('lies down at its ends: no slab of it stands up steeper than snow does', () => {
    const position = bank.getAttribute('position');
    const index = bank.getIndex();
    let steepest = 0;
    for (let i = 0; i < (index?.count ?? 0); i += 3) {
      const at = [0, 1, 2].map((k) => index?.getX(i + k) ?? 0);
      const [a = 0, b = 0, c = 0] = at;
      /* Along the kerb: the drop between two samples of the same ring. */
      for (const [p, q] of [
        [a, b],
        [b, c],
        [c, a],
      ] as const) {
        if (Math.abs(p - q) !== KERB_SNOW.bank.rings + 4) continue;
        const run = Math.hypot(
          position.getX(p) - position.getX(q),
          position.getZ(p) - position.getZ(q),
        );
        steepest = Math.max(steepest, Math.abs(position.getY(p) - position.getY(q)) / run);
      }
    }
    expect(steepest).toBeLessThan(KERB_SNOW.bank.steepest);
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
