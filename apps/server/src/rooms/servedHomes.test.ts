/**
 * What a home must be before a flat can be opened as it.
 *
 * Everything the room reads from a home, checked for each one on the list:
 * its spawn points are on open floor, every thing in it can be walked to by
 * the server's own walls, there is a bed for everybody it says it sleeps,
 * and its flatmates live a day in it without leaving its floor or using a
 * thing it does not have. A home that fails here is half built.
 */

import { describe, expect, it } from 'vitest';
import { MOVEMENT, type ApartmentDef } from '@roomate/content';
import { buildObstacles, interactSpot, isWalkable, simMinutesFor } from '@roomate/sim';
import { FLATMATE_STEP_SECONDS, flatmateBodies, openCast, stepCast } from './flatmates.js';
import { PRESENT_HOME, SERVED_HOMES, servedHome } from './servedHomes.js';
import { ANNEXE } from './testHomes.js';
import { inWall, pathBetween, wallsOf } from './testWalk.js';

const HOMES: readonly ApartmentDef[] = [
  ...SERVED_HOMES.map((id) => {
    const home = servedHome(id);
    if (home === null) throw new Error(`${id} is on the list and is not a home content has`);
    return home;
  }),
  // The home the room's own tests use is held to the same.
  ANNEXE,
];

describe('the list', () => {
  it('has the present home, and nothing a client can name that is not on it', () => {
    expect(SERVED_HOMES).toContain(PRESENT_HOME.id);
    for (const id of ['', 'grocer', 'constructor', 'loft-not-built']) {
      expect(servedHome(id), id).toBeNull();
    }
  });
});

describe.each(HOMES)('$id', (home) => {
  const floor = buildObstacles(home);
  const walls = wallsOf(home);

  it('stands everybody who comes in on open floor', () => {
    expect(home.spawnPoints.length).toBeGreaterThanOrEqual(home.sleeps);
    for (const { x, z } of home.spawnPoints) {
      expect(isWalkable(x, z, MOVEMENT.radius, floor), `${String(x)}, ${String(z)}`).toBe(true);
    }
  });

  it('has a way from the door to every thing in it, and what a home needs', () => {
    const door = home.spawnPoints[0];
    if (door === undefined) throw new Error('no spawn point');
    const usable = home.objects.filter((object) => object.interactAt !== undefined);
    for (const object of usable) {
      const spot = interactSpot(object);
      expect(inWall(walls, spot.x, spot.z), object.id).toBe(false);
      expect(() => pathBetween(home, walls, door, spot), object.id).not.toThrow();
    }
    const kinds = new Set(home.objects.map((object) => object.kind));
    for (const kind of ['fridge', 'sink', 'sofa', 'bed'] as const) {
      expect(kinds.has(kind), kind).toBe(true);
    }
  });

  it('is lived in by its flatmates for a day, on its own floor and its own things', () => {
    let cast = openCast(home, 7, { day: 1, minuteOfDay: 7 * 60 });
    expect(cast.agents.agents.length).toBeGreaterThan(0);
    const ids = new Set(home.objects.map((object) => object.id));
    const west = Math.min(...home.rooms.map((room) => room.x[0]));
    const east = Math.max(...home.rooms.map((room) => room.x[1]));
    const used = new Set<string>();
    const minutes = simMinutesFor(FLATMATE_STEP_SECONDS);
    for (let step = 0; step * minutes < 1440; step += 1) {
      const next = cast.clock.minuteOfDay + minutes;
      cast = stepCast(cast, {
        now:
          next >= 1440
            ? { day: cast.clock.day + 1, minuteOfDay: next - 1440 }
            : { day: cast.clock.day, minuteOfDay: next },
        held: {},
        player: null,
        staged: [],
        household: null,
        obstacles: floor,
        interior: home,
      }).cast;
      for (const body of flatmateBodies(cast, home)) {
        if (body.x < west || body.x > east || body.z < 0 || body.z > home.depth) {
          throw new Error(`${body.id} is off the floor at ${String(body.x)}, ${String(body.z)}`);
        }
      }
      for (const agent of cast.agents.agents) {
        if (agent.activity === 'using' && agent.targetObjectId !== null)
          used.add(agent.targetObjectId);
      }
    }
    expect([...used].filter((id) => !ids.has(id))).toEqual([]);
    expect(used.size).toBeGreaterThan(3);
  }, 60_000);
});
