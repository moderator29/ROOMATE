import { describe, expect, it } from 'vitest';
import { FLAT_3B, type InteriorObjectDef, type WallDef } from '@roomate/content';
import { doorways, easeSwing, sideOf } from './autoDoors.ts';

const wall = (openings: WallDef['openings'], kind: WallDef['kind'] = 'partition'): WallDef => ({
  id: 'w',
  from: [0, 2],
  to: [6, 2],
  kind,
  thickness: 0.1,
  ...(openings === undefined ? {} : { openings }),
});

describe('doorways', () => {
  it('hangs one leaf in a door-sized opening and a pair in a wide one', () => {
    const found = doorways(
      [
        wall([
          { at: 1, width: 0.9 },
          { at: 4, width: 1.6 },
        ]),
      ],
      [],
    );
    expect(found.map((d) => d.leaves)).toEqual([1, 2]);
    expect(found[0]).toMatchObject({ x: 1, z: 2 });
  });

  it('leaves arches, hatches and low walls open', () => {
    expect(
      doorways(
        [
          wall([
            { at: 3, width: 2.6 },
            { at: 1, width: 0.4 },
          ]),
        ],
        [],
      ),
    ).toHaveLength(0);
    expect(doorways([wall([{ at: 1, width: 0.9 }], 'low')], [])).toHaveLength(0);
  });

  it('does not hang a second door where the data already has one', () => {
    const door = { id: 'd', kind: 'door', x: 1.05, z: 2 } as unknown as InteriorObjectDef;
    expect(doorways([wall([{ at: 1, width: 0.9 }])], [door])).toHaveLength(0);
  });

  it('finds doorways in the flat', () => {
    expect(doorways(FLAT_3B.walls, FLAT_3B.objects).length).toBeGreaterThan(0);
  });
});

describe('the swing', () => {
  it('swings away from whoever opened it', () => {
    const [door] = doorways([wall([{ at: 1, width: 0.9 }])], []);
    if (door === undefined) throw new Error('no door');
    expect(sideOf(door, 1, 3)).toBe(-sideOf(door, 1, 1));
  });

  it('eases in and out without overshoot', () => {
    expect(easeSwing(0)).toBe(0);
    expect(easeSwing(1)).toBe(1);
    expect(easeSwing(0.1)).toBeLessThan(0.1);
    expect(easeSwing(2)).toBe(1);
  });
});
