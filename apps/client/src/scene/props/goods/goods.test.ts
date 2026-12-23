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
  HANDLE_AT,
  hasGoodsModel,
  TAKE_HEIGHT,
  type GoodsId,
  type GoodsSolid,
  type ObjectKind,
} from '@roomate/content';
import { Matrix4, Vector3 } from 'three';
import { paintParts, placeParts, type Part } from '../shapes.tsx';
import { GOODS_BAY_BUILDERS } from './bays.ts';
import { heldGoods, nearestPiece, PAW_REACH, PINCH_REACH } from './held.ts';
import { GOODS_BUILDERS, GOODS_MAKERS, goodsPieces } from './index.ts';
import { ART, TICKET_ROWS, type LabelId } from './labelArt.ts';
import { SHEET_SIDE } from '../goodsPaper.ts';
import { shelvingParts } from '../goodsShelving.ts';
import { SHEET_UNIT } from './labelPen.ts';
import { TICKETS } from './labels.ts';
import { measureGoods } from './measure.ts';
import { joinedBays, stockParts } from './shelf.ts';
import { corners, strewn } from './sound.ts';

const WRITE = process.env['GOODS_WRITE'] === '1';
const out = (name: string): string =>
  fileURLToPath(
    new URL(`../../../../../../packages/content/src/props/${name}.ts`, import.meta.url),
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
    out('goodsMeasures'),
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
  writeFileSync(
    out('goodsIds'),
    `/**
 * Every shop good with a model, by id and nothing else: small enough for the
 * first screen. Written by \`pnpm goods:measure\`. Do not edit by hand.
 */
export const GOODS_MODELLED: ReadonlySet<string> = new Set([
${GOODS_IDS.map((id) => `  '${id}',`).join('\n')}
]);
`,
  );
  writeFileSync(
    out('goodsHeld'),
    `/**
 * Where a paw takes each shop good and the solid its fingers stop at, read off
 * the drawn models. Written by \`pnpm goods:measure\`. Do not edit by hand.
 */

import type { GoodsHeld } from './goodsHold.js';

export const GOODS_HELD: Readonly<Record<string, GoodsHeld>> = ${JSON.stringify(
      Object.fromEntries(GOODS_IDS.map((id) => [id, heldGoods(id)])),
    )};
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

/** How far outside a solid a point is, metres: negative inside it. */
function outside(solid: GoodsSolid, p: Vector3): number {
  if (solid.kind === 'block') {
    const [w, h, d] = solid.size;
    const [x, y, z] = solid.at;
    return Math.max(
      Math.abs(p.x - x) - w / 2,
      Math.abs(p.y - y - h / 2) - h / 2,
      Math.abs(p.z - z) - d / 2,
    );
  }
  const { profile } = solid;
  /* Heights are written to the millimetre: the very top may stand a hair over the last. */
  let r = profile[profile.length - 1]?.[1] ?? 0;
  profile.forEach(([y1, r1], i) => {
    const [y0, r0] = profile[i - 1] ?? [y1, r1];
    if (p.y >= y0 && p.y <= y1)
      r = y1 === y0 ? Math.max(r0, r1) : r0 + ((r1 - r0) * (p.y - y0)) / (y1 - y0);
  });
  return Math.hypot(p.x, p.z) - r;
}

describe('a good in a paw', () => {
  it.skipIf(WRITE).each(GOODS_IDS)('%s is taken where its row says', (id) => {
    expect(heldGoods(id)).toEqual(GOODS_PROPS[id].held);
  });

  it.skipIf(WRITE).each(GOODS_IDS)('%s has a solid that is the shape it is drawn', (id) => {
    const { solid, take } = GOODS_PROPS[id].held;
    const pieces = goodsPieces(id, true);
    const at = new Vector3(...take.at);
    const furthest = (points: readonly Vector3[]): number =>
      points.reduce((most, p) => Math.max(most, outside(solid, p)), -Infinity);
    if (take.by === 'two-paw' || take.by === 'onPalm') {
      expect(Math.abs(furthest(pieces.flatMap(({ shape }) => corners(shape))))).toBeLessThan(0.002);
      return;
    }
    /* A handle's solid is the handle; everything else's is the thing. */
    const drawn =
      take.by === 'byHandle' || take.by === 'fisted'
        ? nearestPiece(pieces, new Vector3(...(HANDLE_AT[id] ?? take.at))).points
        : strewn(pieces, 0.004);
    const asked = new Vector3(...(HANDLE_AT[id] ?? [0, at.y, 0]));
    const reached = drawn.filter((p) => {
      if (take.by === 'wrapped') return Math.abs(p.y - at.y) <= PAW_REACH;
      if (take.by !== 'pinched') return p.distanceTo(asked) <= PAW_REACH;
      return (
        p.distanceTo(new Vector3(0, GOODS_PROPS[id].height * TAKE_HEIGHT.pinch, 0)) <= PINCH_REACH
      );
    });
    expect(reached.length, 'nothing is drawn where the paw goes').toBeGreaterThan(0);
    /* Fingers stop on the skin of it: nothing sticks out, and it is really there. */
    expect(Math.abs(furthest(reached))).toBeLessThan(0.004);
  });

  it('has a point on the handle of everything taken by one, and of nothing else', () => {
    const handled = GOODS_IDS.filter((id) => GOODS_PROPS[id].hold === 'handle');
    expect(Object.keys(HANDLE_AT).sort()).toEqual([...handled].sort());
    for (const id of handled) {
      const { gap } = nearestPiece(
        goodsPieces(id, true),
        new Vector3(...(HANDLE_AT[id] ?? [0, 0, 0])),
      );
      expect(gap, `${id}: no drawn handle there`).toBeLessThan(0.02);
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
    const meshes = drawn([...shelvingParts(), ...stockParts(stock)]);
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

  it.each(GOODS_BAY_NAMES)('the %s bay shelves only what is fit to sell', (name) => {
    for (const { id } of GOODS_BAYS[name].flat()) expect(hasGoodsModel(id), id).toBe(true);
  });

  it.each(GOODS_BAY_NAMES)('the %s bay fits its stock and stays light', (name) => {
    const kind = `goods-bay-${name}` as const;
    const meshes = drawn(GOODS_BAY_BUILDERS[kind]());
    expect(meshes.length).toBeLessThanOrEqual(5);
    expect(GOODS_BAYS[name].length).toBeLessThanOrEqual(GOODS_BAY.decks.length);
  });

  it('has a priced ticket for everything the named bays sell, all in one session', () => {
    const sold = new Set(
      GOODS_BAY_NAMES.flatMap((name) => GOODS_BAYS[name].flat().map(({ id }) => id)),
    );
    expect(sold.size).toBeLessThanOrEqual(TICKETS);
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
