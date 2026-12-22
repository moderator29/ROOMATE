import { describe, expect, it } from 'vitest';
import { LOFT_3B, roomWays } from '@roomate/content';
import { roomsInView } from './roomsInView.ts';

const ways = roomWays(LOFT_3B);
const half = Math.atan(Math.tan((70 * Math.PI) / 360) * (390 / 844));
const seen = (
  eye: readonly [number, number],
  towards: readonly [number, number],
  focus: readonly [number, number],
): readonly string[] => [...roomsInView(LOFT_3B.rooms, ways, { eye, towards, half }, focus)].sort();

describe('the rooms a camera can see', () => {
  it('draws the living room alone when it looks into its own corner', () => {
    expect(seen([7.65, 6.83], [-1, -1], [4.2, 3.8])).toEqual(['loft-living']);
  });

  it('draws the kitchen as well when it looks through the wide way to it', () => {
    const rooms = seen([4, 4.5], [1, 0], [5, 4.5]);
    expect(rooms).toContain('loft-kitchen');
    expect(rooms).not.toContain('loft-boss');
  });

  it('draws his room even when the lens stands in the next one', () => {
    const rooms = seen([17.2, 12.5], [0, -1], [17.2, 10.5]);
    expect(rooms).toContain('loft-gallery');
    expect(rooms).toContain('loft-boss');
  });

  it('never draws a room with no way to it from where he is', () => {
    expect(seen([16.2, 14], [0, 1], [17.2, 15])).toEqual(['loft-boss']);
  });

  it('sees more as the view widens, and never less', () => {
    const at = { eye: [7, 10.3] as const, towards: [1, 0] as const };
    const narrow = roomsInView(LOFT_3B.rooms, ways, { ...at, half: 0.2 }, [8, 10.3]);
    const wide = roomsInView(LOFT_3B.rooms, ways, { ...at, half: 1.2 }, [8, 10.3]);
    for (const id of narrow) expect(wide.has(id)).toBe(true);
    expect(wide.size).toBeGreaterThan(narrow.size);
  });
});
