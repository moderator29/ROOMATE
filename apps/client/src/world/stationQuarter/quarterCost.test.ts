/**
 * What the station quarter costs to draw, counted from what it builds, from
 * everywhere a raccoon could stand in it: the platform, the two streets, the
 * lanes behind them and the street under the line. 1,900,000 triangles until
 * 22 December, half of them trees behind a hill and most of the rest bars and
 * sills nobody could make out.
 */

import type { BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { STATION_QUARTER as Q, STATION_QUARTER_LAND } from '@roomate/content';
import { buildLand } from '../districts/Landforms.tsx';
import { streetTiles } from '../districts/StreetBlocks.tsx';
import { QUARTER_LOOK, quarterLots, quarterParts } from './Quarter.tsx';
import { RIDGES } from './StationQuarter.tsx';
import { viaductParts } from './Viaduct.tsx';

/** The most its own building, street and railway may be, before trains, trees and people. */
const MOST = 200_000;
/** As `levelTiles.ts` switches: a tile this near the lens is drawn as built. */
const NEAR_M = 17;

const triangles = (geometry: BufferGeometry | null): number =>
  geometry === null ? 0 : geometry.getAttribute('position').count / 3;

const lots = quarterLots();
const tiles = [...streetTiles(lots, QUARTER_LOOK).values()].flat().map(({ near, far }) => {
  near.computeBoundingBox();
  const box = near.boundingBox;
  if (box === null) throw new Error('a tile with nothing in it');
  return { near: triangles(near), far: triangles(far), box };
});
const fixed = [...quarterParts(), ...viaductParts()].reduce((sum, [, g]) => sum + triangles(g), 0);

/** Every four metres of everywhere there is ground or platform to stand on. */
const eyes: { readonly x: number; readonly z: number }[] = [];
for (let x = Q.lotsFrom; x <= Q.lotsTo; x += 4)
  for (let z = -Q.backFrontZ; z <= Q.backFrontZ; z += 4) eyes.push({ x, z });

describe('Kestrel Rise', () => {
  it('stays inside its share of the budget from everywhere in it, looking every way at once', () => {
    let worst = 0;
    for (const eye of eyes) {
      let sum = fixed;
      for (const { near, far, box } of tiles) {
        const dx = Math.max(box.min.x - eye.x, 0, eye.x - box.max.x);
        const dz = Math.max(box.min.z - eye.z, 0, eye.z - box.max.z);
        sum += Math.hypot(dx, dz) < NEAR_M ? near : far;
      }
      worst = Math.max(worst, sum);
    }
    expect(worst).toBeLessThan(MOST);
  });

  it('has nobody who could see the back of a row that was built without one', () => {
    const backless = lots.filter((lot) => lot.far === true);
    expect(backless.length).toBeGreaterThan(100);
    for (const lot of backless) {
      const back = lot.front - lot.face * lot.depth;
      for (const z of [-Q.backFrontZ, Q.backFrontZ])
        expect((z - back) * lot.face).toBeGreaterThan(0);
    }
  });

  it('has a wooded ridge either side for an eighth of what it cost', () => {
    const { ground, crowns } = buildLand(STATION_QUARTER_LAND, RIDGES);
    /* Twenty triangles a crown at `detail` nought. */
    const cost = (ground.index?.count ?? 0) / 3 + crowns.length * 20;
    expect(crowns.length).toBeGreaterThan(600);
    expect(cost).toBeLessThan(92_000);
  });
});
