import { describe, expect, it } from 'vitest';
import { BOARD_SHAPE, ROOM_LIFE } from '@roomate/content';
import { boardsGeometry } from './boards.ts';
import { LIVELY_ROOMS } from './livelyRooms.ts';

describe('the public rooms', () => {
  it('are asked for by the same rooms that have people and boards', () => {
    expect([...LIVELY_ROOMS].sort()).toEqual(Object.keys(ROOM_LIFE).sort());
    for (const [id, { crowd }] of Object.entries(ROOM_LIFE))
      if (crowd !== undefined) expect(crowd.interior.id).toBe(id);
  });

  it('say something short on every board, and hang it clear of heads and of the ceiling', () => {
    for (const { boards, dress } of Object.values(ROOM_LIFE))
      for (const { id, title, line, y, width, lies = false, onWall = false } of boards) {
        expect(title.length, id).toBeGreaterThan(0);
        expect(line.split(' ').length, id).toBeLessThanOrEqual(12);
        if (lies) continue;
        const half = width / BOARD_SHAPE / 2;
        expect(y - half, id).toBeGreaterThan(onWall ? 1.5 : 2.6);
        expect(y + half, id).toBeLessThan(dress.ceiling);
      }
  });

  it('hang every board on rods that reach the ceiling, all in one mesh', () => {
    for (const { boards, dress } of Object.values(ROOM_LIFE)) {
      if (boards.every(({ lies, onWall }) => lies === true || onWall === true)) continue;
      const geometry = boardsGeometry(boards, dress.ceiling);
      geometry.computeBoundingBox();
      expect(geometry.boundingBox?.max.y).toBeCloseTo(dress.ceiling, 5);
      const uv = geometry.getAttribute('uv');
      for (let i = 0; i < uv.count; i += 1) {
        expect(uv.getY(i)).toBeGreaterThanOrEqual(0);
        expect(uv.getY(i)).toBeLessThanOrEqual(1);
      }
      geometry.dispose();
    }
  });
});
