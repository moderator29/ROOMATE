import { describe, expect, it } from 'vitest';
import type { BufferGeometry } from 'three';
import { MARKINGS } from '@roomate/content';
import { MARKET_ROW_LAYOUT } from '../marketRow.ts';
import { buildRoadGeometry } from './buildRoad.ts';
import { districtRoadNetwork } from './districtNetwork.ts';
import { bendsOf, p2 } from './geometry2d.ts';
import { layoutRoads } from './layout.ts';

const every = (count: number, z: (k: number) => number): ReturnType<typeof p2>[] =>
  Array.from({ length: count }, (_, k) => p2(k, z(k)));

describe('bendsOf', () => {
  it('keeps only the ends of a straight', () => {
    expect(bendsOf(every(11, () => 0))).toEqual([0, 10]);
  });

  it('keeps every sample of a curve', () => {
    expect(bendsOf(every(6, (k) => k * k * 0.1))).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('keeps the corner where two straights meet', () => {
    expect(bendsOf(every(9, (k) => Math.max(0, k - 4)))).toEqual([0, 4, 8]);
  });

  it('keeps a bend that only one of two lines makes', () => {
    expect(
      bendsOf(
        every(9, () => 0),
        every(9, (k) => (k > 3 ? 5 : 4)),
      ),
    ).toContain(3);
  });

  it('cuts a long straight, so a tile never owns the length of a street', () => {
    expect(bendsOf(every(61, () => 0))).toEqual([0, 24, 48, 60]);
  });

  it('copes with nothing and with a single point', () => {
    expect(bendsOf([])).toEqual([]);
    expect(bendsOf([p2(0, 0)])).toEqual([0]);
  });
});

/** Square metres of a part, seen from above and from the sides alike. */
function areaOf(tiles: readonly BufferGeometry[] | undefined): number {
  let sum = 0;
  for (const tile of tiles ?? []) {
    const at = tile.getAttribute('position');
    const index = tile.index;
    if (!index) continue;
    for (let i = 0; i < index.count; i += 3) {
      const [a, b, c] = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
      const u = [at.getX(b) - at.getX(a), at.getY(b) - at.getY(a), at.getZ(b) - at.getZ(a)];
      const v = [at.getX(c) - at.getX(a), at.getY(c) - at.getY(a), at.getZ(c) - at.getZ(a)];
      const [ux = 0, uy = 0, uz = 0] = u;
      const [vx = 0, vy = 0, vz = 0] = v;
      sum += Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) / 2;
    }
  }
  return sum;
}

describe('the road of Market Row', () => {
  const parts = buildRoadGeometry(layoutRoads(districtRoadNetwork(MARKET_ROW_LAYOUT)));

  /* Square metres of the same road cut every metre, before straights were joined. */
  it.each([
    ['asphalt', 62_714.8],
    ['gutter', 2643.4],
    ['kerb', 5300.3],
    ['paving', 19_726.6],
    /* Less by the zebra's wider gaps (22 December): fewer bars, not lost ones. */
    ['paint', 15_336.6],
  ] as const)('%s covers what it covered', (part, was) => {
    expect(Math.abs(areaOf(parts[part]) - was)).toBeLessThan(0.5);
  });

  it('spends no triangles on straight lines', () => {
    const count = Object.values(parts)
      .flat()
      .reduce((sum, tile) => sum + (tile.index?.count ?? 0) / 3, 0);
    expect(count).toBeLessThan(70_000);
  });

  it('lays the lines over the coloured cycle lane, never level with it', () => {
    const heights = new Set<number>();
    for (const tile of parts.paint ?? []) {
      const position = tile.getAttribute('position');
      for (let i = 0; i < position.count; i += 1) heights.add(Math.round(position.getY(i) * 1e4));
    }
    expect([...heights].sort()).toEqual([
      Math.round(MARKINGS.lift * 1e4),
      Math.round((MARKINGS.lift + MARKINGS.overLane) * 1e4),
    ]);
  });
});
