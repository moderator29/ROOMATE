/**
 * The shop's goods, checked as the game draws them.
 *
 * The registry's sizes and weights are measured, not typed: when a maker
 * changes, `pnpm goods:measure` runs this file with `GOODS_WRITE=1` and it
 * writes `packages/content/src/props/goodsMeasures.ts` again. Run plainly, it
 * fails when the file and the makers disagree.
 */

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  GOODS_BAY,
  GOODS_BAY_NAMES,
  GOODS_BAYS,
  GOODS_BUDGET,
  GOODS_IDS,
  GOODS_PROPS,
  type GoodsId,
  type ObjectKind,
} from '@roomate/content';
import { Matrix4 } from 'three';
import { paintParts, placeParts, type Part } from '../shapes.tsx';
import { GOODS_BAY_BUILDERS } from './bays.ts';
import { GOODS_BUILDERS, GOODS_MAKERS } from './index.ts';
import { ART, TICKET_ROWS, type LabelId } from './labelArt.ts';
import { SHEET_SIDE, SHEET_UNIT } from './labelPen.ts';
import { measureGoods } from './measure.ts';
import { bayParts, joinedBays, stockParts } from './shelf.ts';

const WRITE = process.env['GOODS_WRITE'] === '1';
const OUT = fileURLToPath(
  new URL('../../../../../../packages/content/src/props/goodsMeasures.ts', import.meta.url),
);
const mm = (metres: number): number => Math.round(metres * 1000) / 1000;

/** The surfaces a good may be drawn in: each is a material the game already has. */
const SURFACES = new Set(['solid', 'gloss', 'glass', 'glow', 'goods-print']);

if (WRITE) {
  const rows = GOODS_IDS.map((id) => {
    const { size, triangles } = measureGoods(id, true);
    return `  '${id}': [${String(mm(size[0]))}, ${String(mm(size[2]))}, ${String(mm(size[1]))}, ${String(triangles)}],`;
  });
  writeFileSync(
    OUT,
    `/**
 * Each shop good as its maker really builds it: width, depth and height in
 * metres, then triangles near the lens.
 *
 * Written by \`pnpm goods:measure\`. Do not edit by hand.
 */
export const GOODS_MEASURES: Readonly<
  Record<string, readonly [width: number, depth: number, height: number, triangles: number]>
> = {
${rows.join('\n')}
};
`,
  );
}

describe('the goods makers', () => {
  it('has a maker and a builder for every good in the registry', () => {
    expect(Object.keys(GOODS_MAKERS).sort()).toEqual([...GOODS_IDS].sort());
    const kinds: ObjectKind[] = GOODS_IDS.map((id) => GOODS_PROPS[id].kind);
    expect(Object.keys(GOODS_BUILDERS).sort()).toEqual([...kinds].sort());
  });

  it.skipIf(WRITE).each(GOODS_IDS)('%s is as big and as heavy as its row says', (id) => {
    const { size, triangles } = measureGoods(id, true);
    const row = GOODS_PROPS[id];
    expect([mm(size[0]), mm(size[2]), mm(size[1]), triangles]).toEqual([
      row.width,
      row.depth,
      row.height,
      row.triangles,
    ]);
  });

  it.each(GOODS_IDS)('%s is inside its budget, near and across the shop', (id) => {
    expect(measureGoods(id, true).triangles).toBeLessThanOrEqual(GOODS_BUDGET.near);
    expect(measureGoods(id, false).triangles).toBeLessThanOrEqual(GOODS_BUDGET.far);
  });

  it.each(GOODS_IDS)('%s stands on the shelf, in the middle of its own footprint', (id) => {
    for (const fine of [true, false]) {
      expect(Math.abs(measureGoods(id, fine).foot)).toBeLessThan(0.0005);
    }
  });

  it.each(GOODS_IDS)('%s is the same size and weight in every colourway', (id) => {
    const first = measureGoods(id, true, 0);
    GOODS_PROPS[id].ways.forEach((_, way) => {
      const other = measureGoods(id, true, way);
      expect(other.triangles).toBe(first.triangles);
      expect(other.size.map(mm)).toEqual(first.size.map(mm));
    });
  });

  it('draws every good in surfaces the game already has a material for', () => {
    for (const id of GOODS_IDS) {
      const kind = GOODS_PROPS[id].kind;
      const parts = GOODS_BUILDERS[kind]({
        id,
        kind,
        room: 'shop',
        x: 0,
        z: 0,
        width: GOODS_PROPS[id].width,
        depth: GOODS_PROPS[id].depth,
        height: GOODS_PROPS[id].height,
        rotation: 0,
        solid: false,
      });
      for (const part of parts) expect(SURFACES.has(part.surface ?? 'solid'), id).toBe(true);
    }
  });
});

describe('the goods label sheet', () => {
  const cells = (Object.keys(ART) as LabelId[]).map((id) => ({ id, ...ART[id] }));

  it('keeps every label inside the sheet', () => {
    const side = SHEET_SIDE / SHEET_UNIT;
    for (const { id, at, size } of cells) {
      expect(at[0] >= 0 && at[1] >= 0, id).toBe(true);
      /* The rows at the foot are the shelf tickets'. */
      expect(at[0] + size[0] <= side && at[1] + size[1] <= side - TICKET_ROWS, id).toBe(true);
    }
  });

  it('never lays one label over another', () => {
    for (const a of cells) {
      for (const b of cells) {
        if (a.id >= b.id) continue;
        const apart =
          a.at[0] + a.size[0] <= b.at[0] ||
          b.at[0] + b.size[0] <= a.at[0] ||
          a.at[1] + a.size[1] <= b.at[1] ||
          b.at[1] + b.size[1] <= a.at[1];
        expect(apart, `${a.id} over ${b.id}`).toBe(true);
      }
    }
  });
});

const drawn = (parts: readonly Part[]) => paintParts(placeParts(parts, new Matrix4()));

describe('a stocked bay', () => {
  const shelf = (ids: readonly GoodsId[]) => ids.map((id) => ({ id }));
  const stock = [
    shelf(['towel-set', 'laundry-powder', 'bleach-bottle']),
    shelf(['herb-pots', 'desk-cactus', 'small-succulent']),
  ];

  it('is one draw call for each surface, however much is on it', () => {
    const meshes = drawn([...bayParts(), ...stockParts(stock)]);
    const surfaces = meshes.map((mesh) => mesh.surface);
    expect(new Set(surfaces).size).toBe(surfaces.length);
    expect(surfaces.length).toBeLessThanOrEqual(5);
  });

  it('is far lighter across the shop than at the shelf', () => {
    const weigh = (rows: 'front' | 'none'): number =>
      drawn(stockParts(stock, rows)).reduce(
        (sum, { geometry }) => sum + geometry.getAttribute('position').count / 3,
        0,
      );
    expect(weigh('none')).toBeLessThan(weigh('front') / 3);
  });

  it.each(GOODS_BAY_NAMES)('the %s bay fits its stock and stays light', (name) => {
    const kind = `goods-bay-${name}` as const;
    const meshes = drawn(GOODS_BAY_BUILDERS[kind]());
    expect(meshes.length).toBeLessThanOrEqual(5);
    expect(GOODS_BAYS[name].length).toBeLessThanOrEqual(GOODS_BAY.decks.length);
  });

  it('says so when a thing is taller than the room under the next board', () => {
    expect(() => stockParts([shelf(['framed-print'])])).toThrow(/framed-print is too tall/);
  });

  it('joins a whole shop of bays into the meshes one bay has', () => {
    const wall = GOODS_BAY_NAMES.map((name, i) => ({
      name,
      at: [i * GOODS_BAY.width, 0, 0] as const,
      turn: 0,
    }));
    const [first] = wall;
    if (first === undefined) throw new Error('no bays');
    const shop = joinedBays(wall, 'none');
    expect(shop.length).toBeLessThanOrEqual(5);
    const wide = (meshes: ReturnType<typeof joinedBays>): number =>
      Math.max(
        ...meshes.map(({ geometry }) => {
          geometry.computeBoundingBox();
          return geometry.boundingBox?.max.x ?? 0;
        }),
      );
    /* The last bay stands where it was put: nothing is dropped on the way. */
    expect(wide(shop) - wide(joinedBays([first], 'none'))).toBeCloseTo(
      (GOODS_BAY_NAMES.length - 1) * GOODS_BAY.width,
    );
  });

  it('says so when a shelf is given more than fits', () => {
    const crowd = shelf(Array.from({ length: 9 }, () => 'cushion-pair' as const));
    expect(() => stockParts([crowd])).toThrow(/too full/);
    expect(GOODS_BAY.decks.length).toBeGreaterThan(1);
  });
});
