/**
 * Every room has to be walkable to.
 *
 * The nav grid is baked at the real body radius, so a doorway that the
 * furniture has narrowed below a raccoon's width is not a pathfinding
 * problem: it is a wall the player walks into with nothing to tell them
 * why. It is also invisible in a screenshot, which is why it is a test.
 */

import { describe, expect, it } from 'vitest';
import { FLAT_3B } from '@roomate/content';
import { WAYPOINT_REACH, routeBetween } from './navigate.js';

const spawn = FLAT_3B.spawnPoints[0];

/** A point well inside a room, so the test is about the way in, not the edge. */
function middleOf(roomId: string): { readonly x: number; readonly z: number } {
  const room = FLAT_3B.rooms.find((candidate) => candidate.id === roomId);
  if (!room) throw new Error(`no room ${roomId}`);
  return { x: (room.x[0] + room.x[1]) / 2, z: (room.z[0] + room.z[1]) / 2 };
}

describe('every room is reachable from the spawn', () => {
  if (!spawn) throw new Error('the flat has no spawn points');

  for (const room of FLAT_3B.rooms) {
    it(`walks from the spawn into ${room.name}`, () => {
      const target = middleOf(room.id);
      const route = routeBetween(FLAT_3B, spawn, target);
      // The spawn is already in the hall, and a route to where you stand is
      // rightly empty. Everywhere else, an empty route is a sealed room.
      const here = Math.hypot(target.x - spawn.x, target.z - spawn.z) <= WAYPOINT_REACH;
      expect(here || route.length > 0, `no route of a raccoon's width into ${room.id}`).toBe(true);
    });
  }
});
