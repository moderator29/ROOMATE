/**
 * Placing a piece places its points (W-07).
 *
 * Two proofs. The kind table lands where the hand-written anchors already
 * are, on the furniture the game ships, so adopting it moves nobody. And a
 * raccoon can walk to a seat chosen at random in every interior, and in two
 * homes of the new kind (a terrace with seat-steps and a pool deck), and sit.
 */

import { describe, expect, it } from 'vitest';
import {
  FLAT_3B,
  INTERIORS,
  MOVEMENT,
  POINT_TUNING,
  PROPOSED_POINTS,
  REST,
  type InteriorDef,
  type InteriorObjectDef,
  type ProposedPiece,
} from '@roomate/content';
import { createRng } from '../core/rng.js';
import { isWalkable } from '../world/collision.js';
import { buildObstacles } from '../world/obstacles.js';
import {
  approachFor,
  claimPoint,
  freePoints,
  kindRestAnchors,
  nearestFreePoint,
  pickFreePoint,
  pointsFrom,
  pointsIn,
  pointsOf,
  releasePoints,
  restAnchorOf,
  type PlacedPiece,
  type PlacedPoint,
} from './points.js';
import { restAnchorsFor, restFrame } from './rest.js';

const ALL: readonly InteriorDef[] = [
  FLAT_3B,
  ...Object.values(INTERIORS).filter((interior) => interior.id !== FLAT_3B.id),
];

/** Points for a home of the new kind: real kinds looked up, proposed pieces handed in. */
function pointsInHome(pieces: readonly PlacedPiece[]): readonly PlacedPoint[] {
  return pieces.flatMap((p) =>
    p.kind in PROPOSED_POINTS
      ? pointsFrom(p, PROPOSED_POINTS[p.kind as ProposedPiece])
      : pointsOf(p),
  );
}

function piece(
  id: string,
  kind: PlacedPiece['kind'],
  over: Partial<PlacedPiece> = {},
): PlacedPiece {
  return { id, kind, x: 0, z: 0, width: 1, depth: 1, height: 0.8, rotation: 0, ...over };
}

describe('placing points', () => {
  it('turns with the piece', () => {
    const cooker = piece('cooker', 'cooker', { x: 5, z: 5, width: 0.6, depth: 0.6 });
    const front = pointsOf(cooker)[0];
    expect(front?.use).toBe('cook');
    expect(front?.x).toBeCloseTo(5, 3);
    expect(front?.z).toBeCloseTo(5 + 0.3 + POINT_TUNING.standOff, 3);
    expect(front?.facing).toBe(180);
    const turned = pointsOf({ ...cooker, rotation: 90 })[0];
    expect(turned?.x).toBeCloseTo(5 + 0.3 + POINT_TUNING.standOff, 3);
    expect(turned?.z).toBeCloseTo(5, 3);
    expect(turned?.facing).toBe(270);
  });

  it('counts a row of seats off the width: the terrace seat-steps', () => {
    const step = piece('step-1', 'seat-step', { width: 6.4, depth: 0.9, height: 0.45 });
    expect(pointsOf(step), 'not one of the kinds yet, so the game offers nothing').toEqual([]);
    const seats = pointsFrom(step, PROPOSED_POINTS['seat-step']);
    expect(seats).toHaveLength(8);
    expect(seats.every((s) => s.use === 'seat' && s.clip === 'sit-step' && s.y === 0.45)).toBe(
      true,
    );
    const gaps = seats.slice(1).map((s, i) => s.x - (seats[i]?.x ?? 0));
    for (const gap of gaps) expect(gap).toBeGreaterThanOrEqual(POINT_TUNING.minSeatSpacing);
    expect(new Set(seats.map((s) => s.id)).size).toBe(8);
  });

  it('gives a kind with no points nothing', () => {
    expect(pointsOf(piece('rug', 'rug'))).toEqual([]);
  });
});

describe('the kind table against the anchors written by hand', () => {
  it('LANDS ON EVERY AUTHORED SEAT AND BED IN THE GAME', () => {
    let checked = 0;
    for (const interior of ALL) {
      for (const object of interior.objects) {
        for (const authored of object.restAt ?? []) {
          const mine = kindRestAnchors(object, authored.pose);
          const nearest = mine.reduce(
            (least, anchor) =>
              Math.min(least, Math.hypot(anchor.x - authored.x, anchor.z - authored.z)),
            Number.POSITIVE_INFINITY,
          );
          const label = `${interior.id} ${object.id} ${authored.pose}`;
          expect(nearest, label).toBeLessThan(0.1);
          const match = mine.find(
            (anchor) => Math.hypot(anchor.x - authored.x, anchor.z - authored.z) === nearest,
          );
          expect(match?.surfaceY ?? -1, label).toBeCloseTo(authored.surfaceY, 1);
          expect(match?.facing, label).toBe(((authored.facing % 360) + 360) % 360);
          checked += 1;
        }
        const authoredSeats = object.restAt?.filter((a) => a.pose === 'sit').length ?? 0;
        if (authoredSeats > 0) {
          expect(kindRestAnchors(object, 'sit'), `${interior.id} ${object.id}`).toHaveLength(
            authoredSeats,
          );
        }
      }
    }
    expect(checked).toBeGreaterThan(10);
  });

  it('agrees with the rest rules on a dining chair and a stool', () => {
    for (const object of FLAT_3B.objects) {
      if (object.kind !== 'chair' && object.kind !== 'stool') continue;
      const old = restAnchorsFor(object, 'sit')[0];
      const mine = kindRestAnchors(object, 'sit')[0];
      expect(mine?.x).toBeCloseTo(old?.x ?? -1, 3);
      expect(mine?.z).toBeCloseTo(old?.z ?? -1, 3);
      expect(mine?.surfaceY).toBeCloseTo(old?.surfaceY ?? -1, 3);
      expect(mine?.facing).toBe((((old?.facing ?? 0) % 360) + 360) % 360);
    }
  });
});

describe('sharing points', () => {
  const sofa = FLAT_3B.objects.find((o) => o.id === 'sofa');
  if (sofa === undefined) throw new Error('the flat has lost its sofa');
  const points = pointsOf(sofa);
  const seats = points.filter((p) => p.use === 'seat');

  it('one body per cushion, whoever they are', () => {
    const first = seats[0];
    const second = seats[1];
    if (first === undefined || second === undefined) throw new Error('a sofa seats two');
    const withPlayer = claimPoint({}, first.id, 'player');
    expect(withPlayer).not.toBeNull();
    if (withPlayer === null) return;
    expect(claimPoint(withPlayer, first.id, 'guest-1')).toBeNull();
    const both = claimPoint(withPlayer, second.id, 'guest-1');
    expect(both).not.toBeNull();
    if (both === null) return;
    expect(freePoints(points, both, 'seat')).toEqual([]);
    expect(pickFreePoint(createRng(7), points, both, 'seat').point).toBeUndefined();
    expect(freePoints(points, releasePoints(both, 'player'), 'seat')).toEqual([first]);
  });

  it('moving to another seat gives the first one up', () => {
    const [first, second] = seats;
    if (first === undefined || second === undefined) throw new Error('a sofa seats two');
    const moved = claimPoint(claimPoint({}, first.id, 'player') ?? {}, second.id, 'player');
    expect(moved).toEqual({ [second.id]: 'player' });
  });

  it('offers the nearest free one in reach, and nothing from across the room', () => {
    const first = seats[0];
    if (first === undefined) throw new Error('a sofa seats two');
    expect(nearestFreePoint(points, {}, first.approach, 'seat')?.id).toBe(first.id);
    expect(first.approaches[0]).toEqual(first.approach);
    expect(first.approaches).toHaveLength(4);
    expect(nearestFreePoint(points, {}, { x: first.x + 20, z: first.z }, 'seat')).toBeUndefined();
  });
});

/* ------------------------------------------------------------------ */
/* The walk test.                                                      */
/* ------------------------------------------------------------------ */

const CELL = 0.2;

/** Within a stride of somewhere the body can stand: the settle covers the rest. */
const STRIDE = 0.75;
/** Square metres of walkable floor a seat has to open onto. */
const ROOM_SIZED = 6;

/** Every floor cell a body can reach from `from`, by walking. */
function reachableFrom(interior: InteriorDef, from: { x: number; z: number }): Set<string> {
  const obstacles = buildObstacles(interior);
  const cols = Math.ceil(interior.width / CELL);
  const rows = Math.ceil(interior.depth / CELL);
  const key = (c: number, r: number): string => `${c.toString()},${r.toString()}`;
  const open = (c: number, r: number): boolean =>
    c >= 0 &&
    r >= 0 &&
    c < cols &&
    r < rows &&
    isWalkable((c + 0.5) * CELL, (r + 0.5) * CELL, MOVEMENT.radius, obstacles);
  let start: [number, number] | null = null;
  let least = Number.POSITIVE_INFINITY;
  for (let c = 0; c < cols; c += 1) {
    for (let r = 0; r < rows; r += 1) {
      const far = Math.hypot((c + 0.5) * CELL - from.x, (r + 0.5) * CELL - from.z);
      if (far < least && open(c, r)) {
        least = far;
        start = [c, r];
      }
    }
  }
  const seen = new Set<string>();
  if (start === null) return seen;
  const queue: [number, number][] = [start];
  seen.add(key(start[0], start[1]));
  for (let head = 0; head < queue.length; head += 1) {
    const at = queue[head];
    if (at === undefined) break;
    /* Eight ways: a body walks a diagonal, and a doorway is often one cell wide. */
    for (const [dc, dr] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ] as const) {
      const c = at[0] + dc;
      const r = at[1] + dr;
      if (seen.has(key(c, r)) || !open(c, r)) continue;
      seen.add(key(c, r));
      queue.push([c, r]);
    }
  }
  return seen;
}

/** How far the nearest reachable cell is from a spot, in metres. */
function walkGap(reachable: Set<string>, spot: { x: number; z: number }): number {
  let least = Number.POSITIVE_INFINITY;
  for (const cell of reachable) {
    const [c, r] = cell.split(',').map(Number);
    if (c === undefined || r === undefined) continue;
    least = Math.min(least, Math.hypot((c + 0.5) * CELL - spot.x, (r + 0.5) * CELL - spot.z));
  }
  return least;
}

function doorOf(interior: InteriorDef): { x: number; z: number } {
  const door = interior.objects.find((o) => o.kind === 'door' && o.interactAt !== undefined);
  if (door?.interactAt !== undefined) return door.interactAt;
  const room = interior.rooms[0];
  if (room === undefined) throw new Error(`${interior.id} has no rooms`);
  return { x: (room.x[0] + room.x[1]) / 2, z: (room.z[0] + room.z[1]) / 2 };
}

/** Sits at a seat picked by the seeded generator; returns the seat for the asserts. */
function walkInAndSit(
  interior: InteriorDef,
  pieces: readonly PlacedPiece[],
  seed: number,
): PlacedPoint {
  const points = pointsInHome(pieces);
  const picked = pickFreePoint(createRng(seed), points, {}, 'seat').point;
  if (picked === undefined) throw new Error(`${interior.id} has nowhere to sit`);
  /*
   * From the door where the door leads there. A place can be gated (the
   * airport's airside, the Mend's examination bay), so a seat past a gate is
   * judged from its own floor: it must open onto a room-sized stretch a body
   * can walk, never a pocket sealed in by furniture.
   */
  const fromDoor = reachableFrom(interior, doorOf(interior));
  expect(fromDoor.size, `${interior.id} cannot be walked at all`).toBeGreaterThan(20);
  const obstacles = buildObstacles(interior);
  const spot = approachFor(picked, (x, z) => isWalkable(x, z, MOVEMENT.radius, obstacles));
  const reachable = walkGap(fromDoor, spot) < STRIDE ? fromDoor : reachableFrom(interior, spot);
  expect(reachable.size * CELL * CELL, `${interior.id} ${picked.id} is sealed in`).toBeGreaterThan(
    ROOM_SIZED,
  );
  expect(walkGap(reachable, spot), `${interior.id} ${picked.id}`).toBeLessThan(STRIDE);
  const held = claimPoint({}, picked.id, 'player');
  expect(held).toEqual({ [picked.id]: 'player' });
  const anchor = restAnchorOf(picked);
  if (anchor === undefined) throw new Error(`${picked.id} is a seat with no anchor`);
  const frame = restFrame(anchor);
  expect(frame.pose).toBe('sit');
  expect(frame.origin.y).toBeCloseTo(Math.max(0, picked.y - REST.sitSink), 3);
  return picked;
}

function wall(
  id: string,
  from: [number, number],
  to: [number, number],
): InteriorDef['walls'][number] {
  return { id, from, to, kind: 'exterior', thickness: 0.2 };
}

function solid(p: PlacedPiece): InteriorObjectDef {
  /* For the collider only: the walk test needs its footprint, not its kind. */
  return {
    id: p.id,
    kind: 'park-bench',
    room: 'deck',
    x: p.x,
    z: p.z,
    width: p.width,
    depth: p.depth,
    height: p.height,
    rotation: p.rotation,
    /* A seat-step is a stair as well as a seat: it is walked up, not round. */
    solid: p.kind !== 'seat-step',
  };
}

function home(
  id: string,
  width: number,
  depth: number,
  pieces: readonly PlacedPiece[],
): InteriorDef {
  return {
    id,
    name: id,
    width,
    depth,
    cellSize: 0.25,
    rooms: [{ id: 'deck', name: 'Deck', x: [0, width], z: [0, depth], floor: 'board' }],
    walls: [
      wall('n', [0, 0], [width, 0]),
      wall('s', [0, depth], [width, depth]),
      wall('w', [0, 0], [0, depth]),
      wall('e', [width, 0], [width, depth]),
    ],
    objects: pieces.map(solid),
    spawnPoints: [{ x: 1, z: depth - 1 }],
  };
}

/** A tower roof: three seat-steps facing the view, a bar and a fire pit. */
const ROOF_TERRACE: readonly PlacedPiece[] = [
  piece('step-low', 'seat-step', { x: 6, z: 3.0, width: 6.4, depth: 0.9, height: 0.45 }),
  piece('step-mid', 'seat-step', { x: 6, z: 2.1, width: 6.4, depth: 0.9, height: 0.9 }),
  piece('step-top', 'seat-step', { x: 6, z: 1.2, width: 6.4, depth: 0.9, height: 1.35 }),
  piece('bar', 'bar-counter', {
    x: 10.5,
    z: 7,
    width: 2.4,
    depth: 0.6,
    height: 1.05,
    rotation: 180,
  }),
  piece('stool-1', 'bar-stool', {
    x: 9.9,
    z: 6.1,
    width: 0.4,
    depth: 0.4,
    height: 0.75,
    rotation: 0,
  }),
  piece('stool-2', 'bar-stool', {
    x: 11.1,
    z: 6.1,
    width: 0.4,
    depth: 0.4,
    height: 0.75,
    rotation: 0,
  }),
  piece('fire-seat', 'fire-pit-seat', {
    x: 3,
    z: 7,
    width: 2.1,
    depth: 0.6,
    height: 0.45,
    rotation: 180,
  }),
  piece('rail', 'balcony-rail', {
    x: 6,
    z: 8.8,
    width: 10,
    depth: 0.1,
    height: 1.1,
    rotation: 180,
  }),
];

/** A villa's pool deck: loungers, a daybed, steps into the water, an outdoor kitchen. */
const POOL_DECK: readonly PlacedPiece[] = [
  piece('pool', 'pool-edge', { x: 7, z: 3, width: 8, depth: 3.6, height: 0.1 }),
  piece('pool-steps', 'pool-steps', {
    x: 2.4,
    z: 3,
    width: 1.2,
    depth: 1.2,
    height: 0.1,
    rotation: 90,
  }),
  piece('lounger-1', 'lounger', {
    x: 4,
    z: 7.2,
    width: 0.7,
    depth: 1.9,
    height: 0.36,
    rotation: 180,
  }),
  piece('lounger-2', 'lounger', {
    x: 5.4,
    z: 7.2,
    width: 0.7,
    depth: 1.9,
    height: 0.36,
    rotation: 180,
  }),
  piece('daybed', 'daybed', {
    x: 8.5,
    z: 7.4,
    width: 1.8,
    depth: 1.8,
    height: 0.45,
    rotation: 180,
  }),
  piece('island', 'kitchen-island', { x: 12, z: 7.5, width: 2.4, depth: 0.9, height: 0.92 }),
  piece('bench', 'dining-bench', { x: 12, z: 5.2, width: 1.8, depth: 0.4, height: 0.45 }),
];

describe('a walk to a random seat', () => {
  it('IN EVERY INTERIOR THE GAME SHIPS THAT HAS A SEAT', () => {
    let satIn = 0;
    for (const interior of ALL) {
      const hasSeat = pointsIn(interior.objects).some((point) => point.use === 'seat');
      if (!hasSeat) continue;
      for (const seed of [1, 2, 3, 4, 5]) walkInAndSit(interior, interior.objects, seed);
      satIn += 1;
    }
    expect(satIn).toBeGreaterThanOrEqual(3);
    // Every interior, five seeds each: about 2.5 s alone, past 5 s on a loaded machine.
  }, 20_000);

  it('IN EACH NEW HOME: the roof terrace and the pool deck', () => {
    const terrace = home('roof-terrace', 12, 9, ROOF_TERRACE);
    const deck = home('pool-deck', 14, 9, POOL_DECK);
    const clips = new Set<string>();
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      clips.add(walkInAndSit(terrace, ROOF_TERRACE, seed).clip);
      clips.add(walkInAndSit(deck, POOL_DECK, seed).clip);
    }
    expect([...clips].sort()).toEqual(['sit', 'sit-step', 'sit-stool']);
  });

  it('the deck also offers the lounger, the rail, the island and the water', () => {
    const uses = new Set(
      [...pointsInHome(POOL_DECK), ...pointsInHome(ROOF_TERRACE)].map((p) => p.use),
    );
    expect([...uses].sort()).toEqual(['cook', 'lean', 'lie', 'seat', 'swim-entry']);
  });
});
