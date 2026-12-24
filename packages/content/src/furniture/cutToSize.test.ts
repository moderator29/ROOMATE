import { describe, expect, it } from 'vitest';
import type { InteriorObjectDef } from '../apartment/types.js';
import { REST } from '../interactions.js';
import { INTERIORS } from '../building/index.js';
import { BREEZE } from '../homes/devices.js';
import { KITCHEN_3AM } from '../comedy/kitchen3am.js';
import { cutToSize } from './cutToSize.js';

const at = (
  id: string,
  kind: InteriorObjectDef['kind'],
  size: readonly [number, number, number],
  more: Partial<InteriorObjectDef> = {},
): InteriorObjectDef => ({
  id,
  kind,
  room: 'r',
  x: 2,
  z: 3,
  width: size[0],
  depth: size[1],
  height: size[2],
  rotation: 0,
  solid: true,
  ...more,
});

describe('a room cut for raccoons', () => {
  it('seats him at the ruled height with the back of the chair where it was', () => {
    const [chair] = cutToSize([
      at('a', 'armchair', [0.9, 0.85, 0.85], {
        rotation: 90,
        restAt: [{ x: 2.05, z: 3, surfaceY: 0.47, facing: 90, pose: 'sit' }],
      }),
    ]);
    expect(chair?.restAt?.[0]?.surfaceY).toBeCloseTo(REST.seat.cut.cushionM);
    expect(chair?.width).toBe(0.9);
    /* Its back is at x = 2 - 0.85 / 2. */
    expect((chair?.x ?? 0) - (chair?.depth ?? 0) / 2).toBeCloseTo(1.575);
    expect(chair?.z).toBe(3);
  });

  it('brings down what stands on a desk with the desk, and nothing else', () => {
    const [desk, lamp, picture] = cutToSize([
      at('d', 'desk', [1.3, 0.6, 0.75]),
      at('l', 'table-lamp', [0.2, 0.2, 0.4], { elevation: 0.75, x: 2.4 }),
      at('p', 'picture', [0.6, 0.05, 0.5], { elevation: 1.3 }),
    ]);
    expect(desk?.height).toBeCloseTo(REST.cutFor.tableM);
    expect(lamp?.elevation).toBeCloseTo(REST.cutFor.tableM);
    expect(lamp?.height).toBe(0.4);
    expect(picture?.elevation).toBe(1.3);
  });

  it('leaves nothing hanging over a piece it has lowered, in any place that uses it', () => {
    const hotel = Object.entries(INTERIORS).filter(([place]) => /overnight|room-904/.test(place));
    expect(hotel.length).toBeGreaterThan(2);
    for (const [, { objects }] of hotel) expect(cutToSize(objects)).toEqual(objects);
  });
});

describe('what lies on a table without being part of the room', () => {
  it('lies on it as it is cut: the bills the fan blows, the bottle at 3am', () => {
    expect(BREEZE.billTableY - REST.cutFor.tableM).toBeGreaterThan(0);
    expect(BREEZE.billTableY - REST.cutFor.tableM).toBeLessThan(0.01);
    const bottle = KITCHEN_3AM.dressing?.find(({ id }) => id === 'bottle-table');
    expect(bottle?.elevation).toBeCloseTo(REST.cutFor.tableM);
  });
});
