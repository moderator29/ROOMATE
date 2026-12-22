/**
 * The shared places whose walls the server enforces, checked before they are.
 *
 * A place is on the list only if a body could walk it by the server's own
 * walls: every spot a body stands to use a thing is clear of them, and a
 * flood across the floor from one such spot reaches every other, which is
 * every doorway walked through. Then, through a real place room: a pose is
 * stopped at a wall, a held body is not, and a thing that is not there
 * cannot be held.
 */

import { createServer } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { Client, type Room } from '@colyseus/sdk';
import {
  GROCER,
  INTERIORS,
  SEED_DISTRICT,
  interiorAt,
  isPublicPlace,
  type InteriorDef,
} from '@roomate/content';
import { HOLD_MESSAGE, PLACE_ROOM, PRESENCE_MESSAGE, claimResultSchema } from '@roomate/shared';
import { buildObstacles, interactSpot, type Obstacles } from '@roomate/sim';
import { PlaceRoom } from './PlaceRoom.js';
import { ENFORCED_INTERIORS, isEnforcedInterior } from './enforcedInteriors.js';
import { crossesAny } from './pose.js';
import { freePort } from './freePort.js';

const STEP = 0.2;

function wallsOf(interior: InteriorDef): Obstacles {
  return buildObstacles({ ...interior, objects: [] });
}

function inWall(walls: Obstacles, x: number, z: number): boolean {
  return walls.boxes.some((b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ);
}

/** Every floor cell a body's centre can reach from `from` without passing through a wall. */
function flood(
  interior: InteriorDef,
  walls: Obstacles,
  from: { x: number; z: number },
): Set<number> {
  const wide = Math.ceil(interior.width / STEP);
  const deep = Math.ceil(interior.depth / STEP);
  const seen = new Set<number>();
  const queue: [number, number][] = [[Math.floor(from.x / STEP), Math.floor(from.z / STEP)]];
  for (let next = queue.pop(); next !== undefined; next = queue.pop()) {
    const [cx, cz] = next;
    if (cx < 0 || cz < 0 || cx >= wide || cz >= deep) continue;
    const key = cz * wide + cx;
    if (seen.has(key) || inWall(walls, (cx + 0.5) * STEP, (cz + 0.5) * STEP)) continue;
    seen.add(key);
    queue.push([cx + 1, cz], [cx - 1, cz], [cx, cz + 1], [cx, cz - 1]);
  }
  return seen;
}

describe('the checked list', () => {
  it('names only public places that have an interior', () => {
    expect(ENFORCED_INTERIORS.length).toBeGreaterThan(0);
    for (const place of ENFORCED_INTERIORS) {
      expect(isPublicPlace(place), place).toBe(true);
      expect(interiorAt(place), place).not.toBeNull();
    }
    expect(isEnforcedInterior(SEED_DISTRICT)).toBe(false);
    // More interiors exist than are enforced: each is added when it passes.
    expect(Object.keys(INTERIORS).length).toBeGreaterThan(ENFORCED_INTERIORS.length);
  });

  it.each(ENFORCED_INTERIORS)("%s can be walked by the server's own walls", (place) => {
    const interior = interiorAt(place);
    if (interior === null) throw new Error(`no interior at ${place}`);
    const walls = wallsOf(interior);
    const spots = interior.objects
      .filter((object) => object.interactAt !== undefined)
      .map((object) => ({ id: object.id, ...interactSpot(object) }));
    expect(spots.length, 'a place with nothing to stand at proves nothing').toBeGreaterThan(0);
    // Nobody is asked to stand inside a wall.
    expect(spots.filter((spot) => inWall(walls, spot.x, spot.z)).map((spot) => spot.id)).toEqual(
      [],
    );
    // Every doorway is open to the server: one spot reaches all the others.
    const first = spots[0];
    if (first === undefined) return;
    const reached = flood(interior, walls, first);
    const wide = Math.ceil(interior.width / STEP);
    const cut = spots.filter(
      (spot) => !reached.has(Math.floor(spot.z / STEP) * wide + Math.floor(spot.x / STEP)),
    );
    expect(cut.map((spot) => spot.id)).toEqual([]);
  });
});

/**
 * The place room with no limit on pace, so a bot can cross a hall in a few
 * poses. Walls, bounds and holds are the real room's.
 */
class WalkedPlace extends PlaceRoom {
  protected override poseMaxSpeed(): number {
    return 10_000;
  }
}

let server: Server;
let endpoint = '';

beforeAll(async () => {
  const http = createServer();
  server = new Server({ transport: new WebSocketTransport({ server: http }) });
  server.define(PLACE_ROOM, WalkedPlace).filterBy(['area']);
  const port = await freePort();
  endpoint = `http://localhost:${String(port)}`;
  await server.listen(port);
});

afterAll(async () => {
  await server.gracefullyShutdown(false);
});

interface Seen {
  readonly room: Room;
  readonly claims: unknown[];
}

async function stepIn(area: string, at: { x: number; z: number }): Promise<Seen> {
  const room = await new Client(endpoint).joinOrCreate(PLACE_ROOM, {
    area,
    name: 'Ada',
    characterId: 'boss',
    pose: { x: at.x, z: at.z, facing: 0, speed: 0 },
  });
  const seen: Seen = { room, claims: [] };
  room.onMessage(HOLD_MESSAGE.claimResult, (payload: unknown) => seen.claims.push(payload));
  room.onMessage('*', () => undefined);
  return seen;
}

function whereIs(seen: Seen): { x: number; z: number } | undefined {
  let at: { x: number; z: number } | undefined;
  (
    seen.room.state as {
      players?: { forEach: (cb: (p: { x: number; z: number }, key: string) => void) => void };
    }
  ).players?.forEach((player, key) => {
    if (key === seen.room.sessionId) at = { x: player.x, z: player.z };
  });
  return at;
}

async function settle(ms = 300): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function until(check: () => boolean, ms = 4000): Promise<void> {
  const end = Date.now() + ms;
  while (!check()) {
    if (Date.now() > end) throw new Error('timed out waiting');
    await settle(30);
  }
}

/** Two points a short step apart with one of the place's walls between them. */
function eitherSideOfAWall(interior: InteriorDef): {
  from: { x: number; z: number };
  to: { x: number; z: number };
} {
  const walls = wallsOf(interior);
  for (const box of walls.boxes) {
    const along = box.maxX - box.minX > box.maxZ - box.minZ;
    const mid = { x: (box.minX + box.maxX) / 2, z: (box.minZ + box.maxZ) / 2 };
    const half = (along ? box.maxZ - box.minZ : box.maxX - box.minX) / 2 + 0.45;
    const from = along ? { x: mid.x, z: mid.z - half } : { x: mid.x - half, z: mid.z };
    const to = along ? { x: mid.x, z: mid.z + half } : { x: mid.x + half, z: mid.z };
    // The far side may be outdoors: an outer wall is a wall. It must still be
    // inside the room's bounds, or the pose would be pulled back for that instead.
    const inside = (p: { x: number; z: number }, margin: number): boolean =>
      p.x > margin &&
      p.z > margin &&
      p.x < interior.width - margin &&
      p.z < interior.depth - margin;
    for (const [near, far] of [
      [from, to],
      [to, from],
    ] as const) {
      if (
        inside(near, 0.3) &&
        inside(far, -0.9) &&
        !inWall(walls, near.x, near.z) &&
        !inWall(walls, far.x, far.z)
      ) {
        return { from: near, to: far };
      }
    }
  }
  throw new Error('no wall with floor on one side');
}

/** How far from a wall the bot keeps its centre, as a body with a radius does. */
const CLEAR = 0.25;

function grown(walls: Obstacles, by: number): Obstacles['boxes'] {
  return walls.boxes.map((box) => ({
    minX: box.minX - by,
    maxX: box.maxX + by,
    minZ: box.minZ - by,
    maxZ: box.maxZ + by,
  }));
}

/**
 * The cells from one spot to another across open floor, by the shortest
 * way that keeps a body's width from the walls. A path that grazes a wall
 * face proves nothing: no client can walk it, and a rounded coordinate
 * turns touching into crossing.
 */
function pathBetween(
  interior: InteriorDef,
  walls: Obstacles,
  from: { x: number; z: number },
  to: { x: number; z: number },
): { x: number; z: number }[] {
  const wide = Math.ceil(interior.width / STEP);
  const deep = Math.ceil(interior.depth / STEP);
  const cell = (p: { x: number; z: number }): number =>
    Math.floor(p.z / STEP) * wide + Math.floor(p.x / STEP);
  const centre = (key: number): { x: number; z: number } => ({
    x: ((key % wide) + 0.5) * STEP,
    z: (Math.floor(key / wide) + 0.5) * STEP,
  });
  const goal = cell(to);
  const near = grown(walls, CLEAR);
  const tooClose = (x: number, z: number): boolean =>
    near.some((b) => x > b.minX && x < b.maxX && z > b.minZ && z < b.maxZ);
  const cameFrom = new Map<number, number>([[cell(from), -1]]);
  const queue = [cell(from)];
  for (let head = 0; head < queue.length && !cameFrom.has(goal); head += 1) {
    const key = queue[head] ?? 0;
    const cx = key % wide;
    const cz = Math.floor(key / wide);
    for (const [nx, nz] of [
      [cx + 1, cz],
      [cx - 1, cz],
      [cx, cz + 1],
      [cx, cz - 1],
    ] as const) {
      if (nx < 0 || nz < 0 || nx >= wide || nz >= deep) continue;
      const next = nz * wide + nx;
      const at = centre(next);
      if (cameFrom.has(next) || inWall(walls, at.x, at.z)) continue;
      // The thing being walked to may itself be against a wall: the last cell is let in.
      if (next !== goal && tooClose(at.x, at.z)) continue;
      cameFrom.set(next, key);
      queue.push(next);
    }
  }
  if (!cameFrom.has(goal)) throw new Error('no way across the floor with room for a body');
  const cells: { x: number; z: number }[] = [];
  for (let key = goal; key !== -1; key = cameFrom.get(key) ?? -1) cells.push(centre(key));
  cells.reverse();
  // As few straight legs as the walls allow, judged by the server's own test.
  const clearOf = grown(walls, CLEAR / 2);
  const legs: { x: number; z: number }[] = [];
  let here = from;
  let index = 0;
  const stops = [...cells, to];
  while (index < stops.length) {
    let far = index;
    for (let ahead = stops.length - 1; ahead > index; ahead -= 1) {
      const stop = stops[ahead];
      if (stop !== undefined && !crossesAny(here, stop, clearOf)) {
        far = ahead;
        break;
      }
    }
    const next = stops[far];
    if (next === undefined) break;
    legs.push(next);
    here = next;
    index = far + 1;
  }
  return legs;
}

describe('a bot walks every enforced interior', () => {
  it.each(ENFORCED_INTERIORS)(
    '%s: from thing to thing through every doorway, never pulled back',
    async (place) => {
      const interior = interiorAt(place);
      if (interior === null) throw new Error(`no interior at ${place}`);
      const walls = wallsOf(interior);
      const spots = interior.objects
        .filter((object) => object.interactAt !== undefined)
        .map((object) => interactSpot(object));
      const start = spots[0];
      if (start === undefined) throw new Error('nothing to stand at');
      const bot = await stepIn(place, start);
      await until(() => whereIs(bot) !== undefined);
      let seq = 0;
      let here = start;
      // There and back again, so every doorway is crossed both ways.
      for (const spot of [...spots.slice(1), start]) {
        for (const leg of pathBetween(interior, walls, here, spot)) {
          seq += 1;
          bot.room.send(PRESENCE_MESSAGE.pose, { seq, x: leg.x, z: leg.z, facing: 0, speed: 2 });
          await settle(60);
        }
        await until(() => {
          const at = whereIs(bot);
          return at !== undefined && Math.hypot(at.x - spot.x, at.z - spot.z) < 0.02;
        }).catch(() => {
          const at = whereIs(bot);
          throw new Error(
            `stuck at ${String(at?.x)}, ${String(at?.z)} on the way from ${String(here.x)}, ${String(here.z)} to ${String(spot.x)}, ${String(spot.z)}`,
          );
        });
        here = spot;
      }
      await bot.room.leave();
    },
    30_000,
  );
});

describe('an enforced interior, through a real place room', () => {
  const grocer = interiorAt(GROCER);
  if (grocer === null) throw new Error('the grocer has no interior');

  it('stops a pose at a wall, and refuses to hold a thing that is not there', async () => {
    const { from, to } = eitherSideOfAWall(grocer);
    const player = await stepIn(GROCER, from);
    await until(() => whereIs(player) !== undefined);
    await settle(400);
    player.room.send(PRESENCE_MESSAGE.pose, { seq: 1, x: to.x, z: to.z, facing: 0, speed: 1 });
    await settle(400);
    // Still where the server last believed them: the wall is in the way.
    expect(whereIs(player)?.x).toBeCloseTo(from.x, 3);
    expect(whereIs(player)?.z).toBeCloseTo(from.z, 3);

    player.room.send(HOLD_MESSAGE.claim, { requestId: 'r1', objectId: 'throne', verb: 'sit' });
    await until(() => player.claims.length === 1);
    expect(claimResultSchema.parse(player.claims[0])).toMatchObject({ ok: false, code: 'unknown' });
    await player.room.leave();
  });

  it('does not wall-test a body that is holding something', async () => {
    const thing = grocer.objects.find(
      (object) => object.interactAt !== undefined && (object.verbs?.length ?? 0) > 0,
    );
    if (thing === undefined) return;
    const verb = thing.verbs?.[0];
    const spot = interactSpot(thing);
    const player = await stepIn(GROCER, spot);
    await until(() => whereIs(player) !== undefined);
    player.room.send(HOLD_MESSAGE.claim, { requestId: 'r1', objectId: thing.id, verb });
    await until(() => player.claims.length === 1);
    expect(claimResultSchema.parse(player.claims[0])).toMatchObject({ ok: true, phase: 'settled' });
    await settle(300);
    // Onto the thing itself, as a seat or a counter places a body: believed.
    player.room.send(PRESENCE_MESSAGE.pose, {
      seq: 1,
      x: thing.x,
      z: thing.z,
      facing: 0,
      speed: 0,
    });
    await until(() => Math.abs((whereIs(player)?.x ?? Infinity) - thing.x) < 0.01);
    expect(whereIs(player)?.z).toBeCloseTo(thing.z, 3);
    await player.room.leave();
  });

  it('leaves a street as it was: no walls, one holder to a named seat', async () => {
    const player = await stepIn(SEED_DISTRICT, { x: 0, z: 0 });
    await until(() => whereIs(player) !== undefined);
    await settle(400);
    player.room.send(PRESENCE_MESSAGE.pose, { seq: 1, x: 1.2, z: 0, facing: 0, speed: 1 });
    await until(() => Math.abs((whereIs(player)?.x ?? 0) - 1.2) < 0.01);
    player.room.send(HOLD_MESSAGE.claim, {
      requestId: 'r1',
      objectId: 'bench',
      verb: 'sit',
      seat: 1,
    });
    await until(() => player.claims.length === 1);
    expect(claimResultSchema.parse(player.claims[0])).toMatchObject({ ok: true, seat: 1 });
    await player.room.leave();
  });
});
