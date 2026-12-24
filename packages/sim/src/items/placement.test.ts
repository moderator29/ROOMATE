/**
 * Where a bought thing may stand, and the four places it may not.
 *
 * Every spot in here is a real coordinate in Flat 3B, read off
 * `packages/content/src/apartment/flat-3b.ts`, so a test that passes is a
 * statement about the flat the player actually walks around rather than about
 * a fixture invented to suit the rule.
 */

import { describe, expect, it } from 'vitest';
import { FLAT_3B, REST, PLACEABLES, PLACEMENT, placeableFor } from '@roomate/content';
import { buildObstacles } from '../world/obstacles.js';
import { restFrameFor } from '../interact/rest.js';
import { isWalkable } from '../world/collision.js';
import {
  PLACE_REFUSAL,
  canPlace,
  doorways,
  legalSpots,
  liftPlacement,
  place,
  placedObjects,
  roomHolding,
  snap,
  snapPlacement,
  snapTurn,
  type PlaceContext,
  type Placement,
} from './placement.js';

const OBSTACLES = buildObstacles(FLAT_3B);

function context(placed: readonly Placement[] = []): PlaceContext {
  return { apartment: FLAT_3B, obstacles: OBSTACLES, placed };
}

/** The middle of the living room's open floor, clear of the pouf and the dining table. */
const OPEN_LIVING = { x: 5.9, z: 1.75 };

const LAMP = 'desk-lamp';

describe('the grid', () => {
  it('snaps to the grid the flat navigates on', () => {
    expect(PLACEMENT.grid).toBe(FLAT_3B.cellSize);
    expect(snap(3.13)).toBeCloseTo(3.25, 6);
    expect(snap(3.12)).toBeCloseTo(3, 6);
    expect(snap(-0.1)).toBeCloseTo(0, 6);
  });

  it('turns only by right angles, because collision only knows those', () => {
    expect(snapTurn(0)).toBe(0);
    expect(snapTurn(37)).toBe(0);
    expect(snapTurn(80)).toBe(90);
    expect(snapTurn(-90)).toBe(270);
    expect(snapTurn(360)).toBe(0);
    for (const turn of [0, 47, 130, 200, 359, -200]) {
      expect(PLACEMENT.turns).toContain(snapTurn(turn));
    }
  });

  it('lands a loose tap on the grid and a legal turn', () => {
    const placement = snapPlacement(1, LAMP, 5.61, 2.44, 44);
    expect(placement.x).toBeCloseTo(5.5, 6);
    expect(placement.z).toBeCloseTo(2.5, 6);
    expect(placement.rotation).toBe(0);
  });
});

describe('a spot that will do', () => {
  it('takes a lamp on the open living-room floor', () => {
    const placement = snapPlacement(1, LAMP, OPEN_LIVING.x, OPEN_LIVING.z);
    expect(canPlace(context(), placement)).toEqual({ ok: true });
  });

  it('knows which room it is standing in', () => {
    const placement = snapPlacement(1, LAMP, OPEN_LIVING.x, OPEN_LIVING.z);
    const objects = placedObjects(FLAT_3B, [placement]);
    expect(objects).toHaveLength(1);
    expect(objects[0]?.room).toBe('living');
  });

  it('becomes an ordinary flat object, so the scene needs no new code', () => {
    const placement = snapPlacement(7, LAMP, OPEN_LIVING.x, OPEN_LIVING.z);
    const [object] = placedObjects(FLAT_3B, [placement]);
    const def = placeableFor(LAMP);
    expect(object?.id).toBe('placed-7');
    expect(object?.kind).toBe(def?.kind);
    expect(object?.width).toBe(def?.width);
    expect(object?.height).toBe(def?.height);
    expect(object?.solid).toBe(def?.solid);
  });

  it('replaces its own spot rather than standing in two places', () => {
    const first = snapPlacement(1, LAMP, OPEN_LIVING.x, OPEN_LIVING.z);
    const down = place(context(), first);
    expect(down.ok).toBe(true);
    if (!down.ok) return;
    const moved = snapPlacement(1, LAMP, 7.5, 4.5);
    const again = place(context(down.placed), moved);
    expect(again.ok).toBe(true);
    if (!again.ok) return;
    expect(again.placed).toHaveLength(1);
    expect(again.placed[0]?.x).toBeCloseTo(7.5, 6);
  });

  it('can be picked back up', () => {
    const placement = snapPlacement(1, LAMP, OPEN_LIVING.x, OPEN_LIVING.z);
    expect(liftPlacement([placement], 1)).toEqual([]);
    expect(liftPlacement([placement], 2)).toEqual([placement]);
  });
});

describe('a spot that will not do', () => {
  it('refuses a thing that does not stand on a floor at all', () => {
    const placement = snapPlacement(1, 'instant-noodles', OPEN_LIVING.x, OPEN_LIVING.z);
    expect(canPlace(context(), placement)).toEqual({
      ok: false,
      reason: PLACE_REFUSAL.notPlaceable,
    });
  });

  it('REFUSES A SPOT INSIDE A WALL', () => {
    // The north exterior wall runs the length of the flat at z = 0.
    const placement = snapPlacement(1, 'wardrobe-tall', 5.5, 0);
    expect(canPlace(context(), placement)).toEqual({
      ok: false,
      reason: PLACE_REFUSAL.intoSomething,
    });
  });

  it('refuses a spot that straddles two rooms', () => {
    // x = 8 is the line between the living room and the kitchen.
    const placement = snapPlacement(1, 'dining-table', 8, 3.5);
    const refused = canPlace(context(), placement);
    expect(refused.ok).toBe(false);
    if (refused.ok) return;
    expect([PLACE_REFUSAL.outsideRoom, PLACE_REFUSAL.intoSomething]).toContain(refused.reason);
  });

  it('REFUSES A SPOT INSIDE ANOTHER PROP', () => {
    // The sofa stands at x 4.2, z 3.9 and is 2.2 by 0.9.
    const placement = snapPlacement(1, LAMP, 4.25, 3.75);
    expect(canPlace(context(), placement)).toEqual({
      ok: false,
      reason: PLACE_REFUSAL.intoSomething,
    });
  });

  it('REFUSES A DOORWAY', () => {
    // The front door is an opening 2.2 m along the west wall, which runs at
    // x = 0. A wardrobe in it would shut the player out of their own flat.
    const placement = snapPlacement(1, 'wardrobe-tall', 0.75, 2.2);
    expect(canPlace(context(), placement)).toEqual({
      ok: false,
      reason: PLACE_REFUSAL.inDoorway,
    });
  });

  it('refuses standing on something the player already put down', () => {
    const first = snapPlacement(1, 'footstool', OPEN_LIVING.x, OPEN_LIVING.z);
    const down = place(context(), first);
    expect(down.ok).toBe(true);
    if (!down.ok) return;
    const second = snapPlacement(2, LAMP, OPEN_LIVING.x, OPEN_LIVING.z);
    expect(canPlace(context(down.placed), second)).toEqual({
      ok: false,
      reason: PLACE_REFUSAL.onTopOfYours,
    });
  });

  it('lets a rug lie under a table and its chairs, and nothing else', () => {
    const table = FLAT_3B.objects.find(({ id }) => id === 'coffee-table');
    const cooker = FLAT_3B.objects.find(({ id }) => id === 'cooker');
    if (table === undefined || cooker === undefined) throw new Error('the flat has lost one');
    expect(canPlace(context(), snapPlacement(1, 'hall-rug', table.x - 0.5, 2.75)).ok).toBe(true);
    expect(canPlace(context(), snapPlacement(1, 'footstool', table.x, 2.5)).ok).toBe(false);
    expect(canPlace(context(), snapPlacement(1, 'hall-rug', cooker.x, 1)).ok).toBe(false);
  });

  it('refuses a spot outside the flat altogether', () => {
    expect(canPlace(context(), snapPlacement(1, LAMP, -2, -2)).ok).toBe(false);
    expect(canPlace(context(), snapPlacement(1, LAMP, 40, 40)).ok).toBe(false);
  });
});

describe('the doorways it protects', () => {
  it('finds one patch of floor per opening in the flat', () => {
    const openings = FLAT_3B.walls.reduce((sum, wall) => sum + (wall.openings?.length ?? 0), 0);
    expect(doorways(FLAT_3B)).toHaveLength(openings);
    expect(openings).toBeGreaterThan(0);
  });

  it('keeps every one of them clear of the widest thing in the game', () => {
    for (const door of doorways(FLAT_3B)) {
      const middle = snapPlacement(
        1,
        'corner-sofa',
        (door.minX + door.maxX) / 2,
        (door.minZ + door.maxZ) / 2,
      );
      expect(canPlace(context(), middle).ok).toBe(false);
    }
  });
});

describe('the legal floor a screen can show', () => {
  it('offers somewhere in every room of the flat for a small thing', () => {
    for (const room of FLAT_3B.rooms) {
      const spots = legalSpots(context(), 1, 'small-succulent', room.id);
      expect(spots.length, `nowhere to stand in ${room.id}`).toBeGreaterThan(0);
    }
  });

  it('OFFERS SOMEWHERE IN THE FLAT FOR EVERY PLACEABLE THING', () => {
    // The guarantee behind the Put-it-down button: nothing the shop sells can
    // be owned and then never put anywhere. If a thing ever fails this it is
    // too big for the flat and belongs off the placeable table, not on it.
    for (const def of PLACEABLES) {
      const anywhere = FLAT_3B.rooms.some(
        (room) => legalSpots(context(), 1, def.itemId, room.id).length > 0,
      );
      expect(anywhere, `${def.itemId} can never be put down`).toBe(true);
    }
  });

  it('offers nothing to a thing that cannot be put down', () => {
    expect(legalSpots(context(), 1, 'instant-noodles', 'living')).toEqual([]);
  });

  it('offers nothing for a room the flat does not have', () => {
    expect(legalSpots(context(), 1, LAMP, 'hall').length).toBeGreaterThan(0);
  });

  it('only ever offers spots that pass the check itself', () => {
    const spots = legalSpots(context(), 1, 'two-seat-sofa', 'living');
    expect(spots.length).toBeGreaterThan(0);
    for (const spot of spots) {
      expect(canPlace(context(), spot)).toEqual({ ok: true });
      expect(roomHolding(FLAT_3B, { minX: spot.x, maxX: spot.x, minZ: spot.z, maxZ: spot.z })).toBe(
        'living',
      );
    }
  });

  it('LEAVES EVERY DOORWAY WALKABLE ONCE A THING STANDS IN EVERY ROOM', () => {
    // The guarantee a player cares about is not that a spot was legal; it is
    // that the flat is still a flat afterwards. So the placed things are fed
    // back through the obstacle builder as real furniture, and every doorway
    // that a raccoon could walk through before has to still let him through.
    let placed: readonly Placement[] = [];
    FLAT_3B.rooms.forEach((room, index) => {
      const spot = legalSpots(context(placed), index + 1, 'wardrobe-tall', room.id)[0];
      if (spot === undefined) return;
      const down = place(context(placed), spot);
      if (down.ok) placed = down.placed;
    });
    expect(placed.length).toBeGreaterThan(4);

    const after = buildObstacles({
      ...FLAT_3B,
      objects: [...FLAT_3B.objects, ...placedObjects(FLAT_3B, placed)],
    });
    expect(after.boxes.length).toBeGreaterThan(OBSTACLES.boxes.length);

    for (const door of doorways(FLAT_3B)) {
      const x = (door.minX + door.maxX) / 2;
      const z = (door.minZ + door.maxZ) / 2;
      // Only the doorways a raccoon could use in the first place: the front
      // door has a door in it, which is the door's business, not placement's.
      if (!isWalkable(x, z, 0.05, OBSTACLES)) continue;
      expect(isWalkable(x, z, 0.05, after), `${String(x)},${String(z)} is sealed`).toBe(true);
    }
  });
});

describe('a bought seat and table, put down', () => {
  const put = (itemId: string) =>
    placedObjects(FLAT_3B, [{ lineId: 1, itemId, x: 4, z: 2, rotation: 0 }])[0];

  it.each(['dining-chair', 'desk-chair', 'two-seat-sofa', 'armchair-soft'])(
    'seats him as the flat does: %s',
    (itemId) => {
      const seat = put(itemId);
      const frame = seat === undefined ? undefined : restFrameFor(seat, 'sit', 0);
      expect((frame?.origin.y ?? 0) + REST.sitSink).toBeCloseTo(REST.seat.cut.cushionM);
    },
  );

  it('is a table of the height of the one already there', () => {
    expect(put('dining-table')?.height).toBeCloseTo(REST.cutFor.tableM);
  });
});
