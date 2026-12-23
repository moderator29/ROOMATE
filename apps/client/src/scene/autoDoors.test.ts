import { describe, expect, it } from 'vitest';
import {
  FLAT_3B,
  GLASSHOUSE,
  INTERIORS,
  OVERNIGHT_KEYED_DOORS,
  PORTALS,
  TERN_HOUSE_12A,
  TERN_LANDING_12,
  hostAtDoor,
  type InteriorObjectDef,
  type WallDef,
} from '@roomate/content';
import {
  DOOR_OBJECT_SWING,
  doorObjectAngle,
  doorways,
  easeSwing,
  inwardSide,
  opensOnApproach,
  sideOf,
} from './autoDoors.ts';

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

describe('a door object opens into the room', () => {
  const door = (interior: { readonly objects: readonly InteriorObjectDef[] }, id: string) => {
    const found = interior.objects.find((o) => o.id === id);
    if (found === undefined) throw new Error(`no ${id}`);
    return found;
  };

  /** Where the free edge of the leaf ends up, fully open, in world x and z. */
  const freeEdge = (o: InteriorObjectDef): readonly [number, number] => {
    const swing = doorObjectAngle(o, 1);
    // The leaf runs +z from a hinge at -depth/2, in the door's own frame.
    const lx = Math.sin(swing) * o.depth;
    const lz = -o.depth / 2 + Math.cos(swing) * o.depth;
    const turn = (o.rotation * Math.PI) / 180;
    return [
      o.x + lx * Math.cos(turn) + lz * Math.sin(turn),
      o.z - lx * Math.sin(turn) + lz * Math.cos(turn),
    ];
  };

  it.each([
    ['Flat 3B', FLAT_3B, 'door-front'],
    ['the glasshouse', GLASSHOUSE, 'door-front'],
    ['12A', TERN_HOUSE_12A, 'door-front'],
    ['the landing', TERN_LANDING_12, 'door-12a'],
  ] as const)('%s: the leaf ends on the side somebody opens it from', (_, interior, id) => {
    const o = door(interior, id);
    const at = o.interactAt;
    if (at === undefined) throw new Error('no interactAt');
    const [ex, ez] = freeEdge(o);
    const turn = (o.rotation * Math.PI) / 180;
    const across = (x: number, z: number) =>
      (x - o.x) * Math.cos(turn) - (z - o.z) * Math.sin(turn);
    expect(Math.sign(across(ex, ez))).toBe(Math.sign(across(at.x, at.z)));
  });

  it('walking up and using the verb turn the leaf the same way, along one curve', () => {
    const o = door(FLAT_3B, 'door-front');
    expect(doorObjectAngle(o, 1)).toBeCloseTo(DOOR_OBJECT_SWING * inwardSide(o));
    expect(doorObjectAngle(o, 0)).toBe(0);
    expect(Math.sign(doorObjectAngle(o, 0.3))).toBe(inwardSide(o));
  });

  it("swings Flat 3B's front door into the hall, east of the wall", () => {
    expect(freeEdge(door(FLAT_3B, 'door-front'))[0]).toBeGreaterThan(0.5);
  });
});

describe('a door that says no', () => {
  it('stays shut as he walks up, in every place, and one that takes him opens', () => {
    const refused = new Set(
      PORTALS.filter(
        ({ id, to, objectId }) =>
          to === null || id in OVERNIGHT_KEYED_DOORS || hostAtDoor(objectId) !== null,
      ).map(({ objectId }) => objectId),
    );
    const doors = Object.values(INTERIORS).flatMap(({ objects }) =>
      objects.filter(({ id, kind }) => kind === 'door' && PORTALS.some((p) => p.objectId === id)),
    );
    expect(refused.size).toBeGreaterThan(5);
    for (const door of doors)
      expect(opensOnApproach(door, null), door.id).toBe(!refused.has(door.id));
  });
});
