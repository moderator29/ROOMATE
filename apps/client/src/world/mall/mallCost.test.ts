/**
 * What the mall's fixed fabric costs, counted where it is built.
 *
 * The harness page builds all three floors' shops for the films. The game
 * builds the floor the player is on (`MallShell`'s `floor`), and this holds
 * that to a number a phone can carry, so a new shop fit cannot quietly put
 * the place back over its budget.
 */

import { describe, expect, it } from 'vitest';
import { MALL_ESCALATORS } from '@roomate/content';
import type { BufferGeometry } from 'three';
import { buildEscalator, type HandrailKey } from './escalatorModel.ts';
import { MallBuilder } from './mallGeometry.ts';
import type { MallMaterialKey } from './mallMaterials.ts';
import { buildMallPlanting } from './plantingModel.ts';
import { buildMallShell } from './shellModel.ts';
import { buildMallFloor } from './floorModel.ts';
import { buildShopFronts } from './ShopFronts.tsx';

interface Cost {
  readonly meshes: number;
  readonly triangles: number;
}

function costOf(build: (b: MallBuilder<MallMaterialKey>) => void): Cost {
  const b = new MallBuilder<MallMaterialKey>();
  build(b);
  const built: Map<string, BufferGeometry> = b.build();
  let triangles = 0;
  for (const g of built.values())
    triangles += (g.index === null ? g.getAttribute('position').count : g.index.count) / 3;
  for (const g of built.values()) g.dispose();
  return { meshes: built.size, triangles: Math.round(triangles) };
}

/** The fabric that casts shadow, and so is drawn twice. */
const fabric = (): Cost =>
  costOf((b) => {
    buildMallShell(b);
    buildMallFloor(b);
  });

const fittings = (fitted: 'all' | 'g' | 'none'): Cost =>
  costOf((b) => {
    buildMallPlanting(b);
    buildShopFronts(
      b,
      13,
      fitted === 'all' ? undefined : { fitted: (unit) => fitted === 'g' && unit.level === 'g' },
    );
    const rails = new MallBuilder<HandrailKey>();
    for (const escalator of MALL_ESCALATORS) buildEscalator(b, rails, escalator);
    for (const g of rails.build().values()) g.dispose();
  });

/* Three whole floors of shops are built here: seconds of work on a busy machine. */
describe('what the static mall costs in the game', { timeout: 60_000 }, () => {
  it('fits one floor of shops for about a quarter of all three', () => {
    const all = fittings('all').triangles;
    const ground = fittings('g').triangles;
    expect(ground).toBeLessThan(all * 0.4);
    /* The fronts and signs of the floors above are still there to look up at. */
    expect(ground).toBeGreaterThan(fittings('none').triangles);
  });

  it('keeps the ground floor a player stands on under its budget', () => {
    const cast = fabric();
    const still = fittings('g');
    /* The casting fabric is drawn into the shadow map as well as the picture. */
    expect(cast.triangles * 2 + still.triangles).toBeLessThan(200_000);
    /* One mesh a material, twice over: the fabric and the fittings. */
    expect(cast.meshes + still.meshes).toBeLessThan(48);
  });
});
