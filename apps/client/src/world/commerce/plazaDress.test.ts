/** Glasswharf Plaza dressed: the floor is laid where he walks, every front has its goods, and the houses stay light. */

import { describe, expect, it } from 'vitest';
import {
  BUILDING_DESIGNS,
  GLASSWHARF_ARRIVAL,
  GLASSWHARF_DOORS,
  GLASSWHARF_GALLERY,
  GLASSWHARF_PLAZA,
  GLASSWHARF_UNITS,
  PLAZA_FLOOR,
  PLAZA_KIOSK,
  PLAZA_NEIGHBOURS,
  ROOM_DRESS,
  brandById,
} from '@roomate/content';
import { assembleBuilding } from '@roomate/world';
import { bakeParts, mergeFamily } from '../building/kit/geometry.ts';
import { plazaFloorPieces, plazaSlabs } from './plazaFloor.ts';
import { frontGeometry, type Front } from './shopFronts.ts';
import { goodsOf } from './shopGoods.ts';

const FRONTS: readonly Front[] = [
  ...GLASSWHARF_UNITS.map((slot) => ({ slot, floor: 0 })),
  ...GLASSWHARF_GALLERY.map((slot) => ({ slot, floor: 4.75 })),
].map(({ slot, floor }) => {
  const brand = brandById(slot.brandId);
  if (brand === undefined) throw new Error(`no brand ${slot.brandId}`);
  return { slot, brand, floor };
});

describe('the floor of the plaza', () => {
  const slabs = plazaSlabs();

  it('is under him wherever he can stand', () => {
    for (let x = 6.4; x < GLASSWHARF_PLAZA.width; x += 1.3)
      for (let z = 5.4; z < GLASSWHARF_PLAZA.depth; z += 1.3)
        expect(
          slabs.some(
            (s) =>
              Math.abs(s.x - x) <= s.width / 2 + 0.02 && Math.abs(s.z - z) <= s.depth / 2 + 0.02,
          ),
          `${String(x)}, ${String(z)}`,
        ).toBe(true);
  });

  it('is two tones, and flat enough that his feet are never in it', () => {
    const light = slabs.map(({ colour }) => colour.r + colour.g + colour.b);
    expect(Math.max(...light) / Math.min(...light)).toBeGreaterThan(1.5);
    const pieces = plazaFloorPieces();
    pieces.computeBoundingBox();
    expect(pieces.boundingBox?.max.y).toBeLessThan(0.025);
  });

  it('leads from the crossing to the doors, and to the kiosk', () => {
    const [toDoors, toKiosk] = PLAZA_FLOOR.ways;
    if (toDoors === undefined || toKiosk === undefined) throw new Error('two ways');
    expect(toDoors.width).toBeGreaterThanOrEqual(2.4);
    expect(Math.abs(toDoors.from[0] - GLASSWHARF_ARRIVAL.x)).toBeLessThan(0.5);
    const doors = GLASSWHARF_DOORS.from + GLASSWHARF_DOORS.width / 2;
    expect(Math.abs(toDoors.to[0] - doors)).toBeLessThan(0.3);
    expect(Math.abs(toKiosk.to[1] - PLAZA_KIOSK.z)).toBeLessThan(0.3);
  });

  it('has no doormat laid over it', () => {
    expect(ROOM_DRESS['glasswharf-plaza'].mats).toEqual([]);
  });
});

describe('the fronts of the plaza', () => {
  it('have goods behind the glass, every one', () => {
    for (const { slot, brand, floor } of FRONTS) {
      const goods = goodsOf(slot, brand, floor);
      expect(goods.length, brand.id).toBeGreaterThan(12);
      /* Along its own frame: inside the walls, and behind the pane. */
      const turn = (slot.facing * Math.PI) / 180;
      for (const good of goods) {
        const [dx, dz] = [good.x - slot.x, good.z - slot.z];
        const across = dx * Math.cos(turn) - dz * Math.sin(turn);
        const forward = dx * Math.sin(turn) + dz * Math.cos(turn);
        expect(Math.abs(across) + good.width / 2, brand.id).toBeLessThan(slot.width / 2);
        expect(forward + good.depth / 2, brand.id).toBeLessThan(slot.depth / 2 - 0.09);
        expect(good.y + good.height, brand.id).toBeLessThan(slot.height);
      }
    }
  });

  it('are four pieces however many there are', () => {
    const { outside, rooms, lamps, glass } = frontGeometry(FRONTS);
    for (const piece of [outside, rooms, lamps, glass])
      expect(piece.getAttribute('position').count).toBeGreaterThan(FRONTS.length * 20);
  });
});

describe('the houses round the plaza', () => {
  it('cost under seventy thousand triangles on the dearest side', () => {
    const cost = new Map<number, number>();
    for (const { id, design: name, x, z, facing, backdrop } of PLAZA_NEIGHBOURS) {
      const design = BUILDING_DESIGNS[name];
      if (design === undefined) throw new Error(`no design ${name}`);
      const { parts } = assembleBuilding(
        { id, design, x, z, facing },
        backdrop === true ? 'mid' : 'near',
      );
      let triangles = 0;
      for (const [family, buffers] of bakeParts(parts)) {
        const geometry = mergeFamily(family, [buffers]);
        triangles += (geometry.index?.count ?? geometry.getAttribute('position').count) / 3;
      }
      cost.set(facing, (cost.get(facing) ?? 0) + triangles);
    }
    expect(Math.max(...cost.values())).toBeLessThan(70_000);
  });
});
