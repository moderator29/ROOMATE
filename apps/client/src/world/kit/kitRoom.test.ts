import { describe, expect, it } from 'vitest';
import { Box3, type BufferGeometry, Vector3 } from 'three';
import { buildShopRoom, ROOM_DEPTH, type ShopRoom } from './kitRoom.ts';
import { DISPLAYS } from './kitTextures.ts';

const ROOM: ShopRoom = {
  x0: -4,
  x1: 4,
  ceiling: 2.86,
  front: 5,
  back: 5 - ROOM_DEPTH,
  door: 1.1,
  doorWidth: 1.02,
  riser: 0.44,
  display: 0,
  seed: 41,
  paint: '#22413b',
};

function build(display: number): readonly BufferGeometry[] {
  return [buildShopRoom({ ...ROOM, display })];
}

describe('the shop behind the glass', () => {
  for (const [name, display] of Object.entries(DISPLAYS)) {
    it(`${name}: stands inside its own walls, and never through the glass`, () => {
      for (const g of build(display)) {
        g.computeBoundingBox();
        const b = g.boundingBox;
        if (b === null) throw new Error('no box');
        expect(b.min.x).toBeGreaterThan(ROOM.x0 - 0.06);
        expect(b.max.x).toBeLessThan(ROOM.x1 + 0.06);
        expect(b.min.z).toBeGreaterThan(ROOM.back - 0.01);
        expect(b.max.z).toBeLessThan(ROOM.front + 0.01);
        expect(b.min.y).toBeGreaterThan(-0.01);
        expect(b.max.y).toBeLessThan(ROOM.ceiling + 0.01);
      }
    });

    it(`${name}: leaves the way in from the door clear`, () => {
      for (const g of build(display)) {
        const at = g.getAttribute('position');
        const corner = new Vector3();
        for (let i = 0; i < at.count; i += 3) {
          const b = new Box3();
          for (let k = 0; k < 3; k += 1) b.expandByPoint(corner.fromBufferAttribute(at, i + k));
          /* The floor, the ceiling and the lamps are over and under the way in. */
          if (b.max.y < 0.12 || b.min.y > 1.5) continue;
          const inWay =
            b.max.x > ROOM.door - 0.45 && b.min.x < ROOM.door + 0.45 && b.max.z > ROOM.front - 0.8;
          /* The two side walls and the back wall are not in it either. */
          expect(inWay).toBe(false);
        }
      }
    });

    it(`${name}: is lit, and cheap enough for a street of them`, () => {
      let triangles = 0;
      let light = 0;
      let count = 0;
      for (const g of build(display)) {
        const colour = g.getAttribute('color');
        triangles += g.getAttribute('position').count / 3;
        for (let i = 0; i < colour.count; i += 1) light += colour.getX(i);
        count += colour.count;
      }
      expect(triangles).toBeLessThan(26_000);
      expect(triangles).toBeGreaterThan(1_000);
      expect(light / count).toBeGreaterThan(0.16);
    });
  }
});
