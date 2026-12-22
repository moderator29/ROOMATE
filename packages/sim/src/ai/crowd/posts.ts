/**
 * Where people stand when they get somewhere: a post each, and a cap per place.
 *
 * Every routine ends its walk at the station's own point, give or take a
 * metre, so at eight in the morning on Market Row nineteen people stood on
 * the coffee stall and sixteen on Second Thread's step, and the spacing
 * pass could only press each pile into a disc of bodies a metre and a half
 * apart. That disc is the founder's "jam-packed": 126 people with four or
 * more others inside three metres.
 *
 * So a place has room for a few, and the room has a shape. A station holds
 * at most `CROWD.posts.capacity[kind]` people standing about outside it,
 * at posts strung along the pavement through its door, `spacingMetres`
 * apart, either side of the door and never in front of it (the door and
 * the counter's front are where the queue is). Anybody past the cap is
 * inside: in the shop, in the hall, round the back of the stall. They are
 * counted with the indoors and drawn by nobody.
 *
 * A post is kept for as long as the person stays, so somebody arriving
 * never moves somebody already there; a newcomer takes the lowest free
 * post. Deterministic: the only order is the citizens' own, and the only
 * memory is the posts handed out last step.
 */

import { CROWD, PEOPLE_PLACEMENT, type PauseReason, type StopKind } from '@roomate/content';
import { hasRoom } from '../place/placement.js';
import type { Point } from '../navigate.js';
import { outOfBlocks, type CrowdGround, type CrowdStation } from './ground.js';
import { shortOfWalls } from './pavement.js';

export interface CrowdPost {
  /** The line this post is on: a station's id, or a kerb's (`waitKey`). */
  readonly stationId: string;
  readonly slot: number;
  readonly x: number;
  readonly z: number;
}

/**
 * Somebody who has stopped and needs somewhere to stand: at a station they
 * have arrived at, or at a kerb on the way.
 */
export interface Arrival {
  readonly id: string;
  /** The line they join: a station's id, or a kerb's (`waitKey`). */
  readonly key: string;
  /** Most people on this line at once. */
  readonly capacity: number;
  /** How many slots a newcomer looks along for a free one. */
  readonly search: number;
  /** Where the line's slot `n` is. */
  readonly spot: (slot: number) => Point;
  /**
   * What happens to somebody who finds the line full: `inside`, gone into
   * the shop; or `stay`, standing where the routine put them. Nobody waiting
   * at a kerb vanishes in the middle of a pavement.
   */
  readonly full: 'inside' | 'stay';
}

/**
 * Where somebody goes whose pause has no room: a window-shopper steps into
 * the shop, and somebody early for where they are going waits inside it.
 * A kerb and a pocket have no inside, so those stay where they are.
 */
const PAUSE_FULL: Readonly<Record<PauseReason, Arrival['full']>> = {
  window: 'inside',
  waiting: 'inside',
  crossing: 'stay',
  checking: 'stay',
};

/**
 * How many frontage slots lie within `CROWD.posts.reachMetres` of the door:
 * slot `n` is `(floor(n / 2) + 0.5)` steps out, so nobody waits half a
 * street away from what they came for.
 */
function slotsWithinReach(): number {
  const { reachMetres, spacingMetres } = CROWD.posts;
  return 2 * Math.max(0, Math.floor(reachMetres / spacingMetres - 0.5) + 1);
}

/** A station arrival: the frontage either side of its door. */
export function stationArrival(
  ground: CrowdGround,
  id: string,
  station: CrowdStation,
  kind: StopKind,
): Arrival {
  return {
    id,
    key: station.id,
    capacity: postCapacity(kind),
    search: Math.min(postCapacity(kind) * CROWD.posts.searchFactor, slotsWithinReach()),
    spot: (slot) => postSpot(ground, station, slot),
    full: 'inside',
  };
}

/**
 * Which kerb line a pause belongs to: the spot, to the decimetre, and the
 * way the walk was going, to the nearest eighth of a turn. People arriving
 * at one corner from two directions make two short lines, not one long one.
 */
function waitKey(x: number, z: number, heading: number): string {
  const eighth = Math.round((heading / (Math.PI * 2)) * 8);
  return `wait:${Math.round(x * 10)}:${Math.round(z * 10)}:${((eighth % 8) + 8) % 8}`;
}

/**
 * Somebody paused on their way, at a kerb, a window or a sign: the first at
 * the spot itself, everybody after them back along the way they came, a
 * queue's step apart. Measured before this, twelve people waited on one
 * corner of Market Row at one in the afternoon, a knot nobody had chosen.
 */
export function waitArrival(
  ground: CrowdGround,
  id: string,
  x: number,
  z: number,
  heading: number,
  reason: PauseReason,
): Arrival {
  const step = CROWD.posts.waitSpacingMetres;
  const backX = -Math.sin(heading);
  const backZ = -Math.cos(heading);
  return {
    id,
    key: waitKey(x, z, heading),
    capacity: CROWD.posts.waitLine,
    /* A kerb line never wanders off down the street: past its own length, it is full. */
    search: CROWD.posts.waitLine,
    /* Back along the line of somebody who had just come out of a door is the shop. */
    spot: (slot) =>
      shortOfWalls(
        ground.ways,
        { x, z },
        outOfBlocks(ground.blocks, x + backX * slot * step, z + backZ * slot * step),
      ),
    full: PAUSE_FULL[reason],
  };
}

/** How many people stand about outside a station of this kind. */
function postCapacity(kind: StopKind): number {
  return CROWD.posts.capacity[kind];
}

/**
 * Which way the pavement runs past a station: the ring's own direction at
 * the point nearest its door. A unit vector.
 */
function frontageOf(ground: CrowdGround, station: CrowdStation): Point {
  const ring = ground.ways[station.way]?.points ?? [];
  const count = ring.length;
  if (count < 2) return { x: Math.cos(station.facing), z: -Math.sin(station.facing) };
  const before = ring[(station.at - 1 + count) % count];
  const after = ring[(station.at + 1) % count];
  if (before === undefined || after === undefined) return { x: 1, z: 0 };
  const dx = after.x - before.x;
  const dz = after.z - before.z;
  const length = Math.hypot(dx, dz);
  return length < 1e-6 ? { x: 1, z: 0 } : { x: dx / length, z: dz / length };
}

/**
 * Where post `slot` is: alternately either side of the door, half a step
 * out first, so slot 0 and 1 flank the door and nobody stands in it.
 */
function postSpot(ground: CrowdGround, station: CrowdStation, slot: number): Point {
  let known = SPOTS.get(station);
  if (known === undefined) {
    known = [];
    SPOTS.set(station, known);
  }
  const cached = known[slot];
  if (cached !== undefined) return cached;
  const spot = workOutSpot(ground, station, slot);
  known[slot] = spot;
  return spot;
}

/**
 * Post spots, kept beside the station they belong to. A station's frontage
 * and the stalls round it are fixed for as long as its ground is, and a
 * full place is asked for its spots again every step by whoever is still
 * waiting to get in. A cache, not state: the same question, the same answer.
 */
const SPOTS = new WeakMap<CrowdStation, Point[]>();

function workOutSpot(ground: CrowdGround, station: CrowdStation, slot: number): Point {
  const along = frontageOf(ground, station);
  const side = slot % 2 === 0 ? 1 : -1;
  const out = (Math.floor(slot / 2) + 0.5) * CROWD.posts.spacingMetres * side;
  return shortOfWalls(
    ground.ways,
    station,
    outOfBlocks(ground.blocks, station.x + along.x * out, station.z + along.z * out),
  );
}

/**
 * Hands out the posts for this step.
 *
 * Two rounds, in the order the arrivals are given: first everybody keeps
 * the post they already hold on the same line, then newcomers take the
 * lowest free one. A slot is free only if no other line's post is within
 * the street's placement rule (`PEOPLE_PLACEMENT.outdoor`, the same `hasRoom` the
 * people in a place use) against the other lines' posts: stalls stand side by side and their posts
 * share a pavement, so the cap is on the pavement, not only the station.
 * Whoever finds none free is `inside` or keeps the routine's own spot.
 */
export function assignPosts(
  arrivals: readonly Arrival[],
  previous: Readonly<Record<string, CrowdPost>>,
): { posts: Record<string, CrowdPost>; inside: ReadonlySet<string> } {
  const posts: Record<string, CrowdPost> = {};
  const taken = new Map<string, Set<number>>();
  const takenAt = (key: string): Set<number> => {
    const known = taken.get(key);
    if (known !== undefined) return known;
    const fresh = new Set<number>();
    taken.set(key, fresh);
    return fresh;
  };

  for (const arrival of arrivals) {
    const held = previous[arrival.id];
    if (held === undefined || held.stationId !== arrival.key) continue;
    const slots = takenAt(held.stationId);
    if (slots.size >= arrival.capacity || slots.has(held.slot)) continue;
    slots.add(held.slot);
    posts[arrival.id] = held;
  }

  const handed: CrowdPost[] = Object.values(posts);
  /* Its own line is spaced by its own step; every other line's post counts against the rule. */
  const crowded = (spot: Point, key: string): boolean =>
    !hasRoom(
      spot,
      handed.filter((other) => other.stationId !== key),
      PEOPLE_PLACEMENT.outdoor,
    );

  const inside = new Set<string>();
  for (const arrival of arrivals) {
    if (posts[arrival.id] !== undefined) continue;
    const slots = takenAt(arrival.key);
    let found: CrowdPost | null = null;
    if (slots.size < arrival.capacity) {
      for (let slot = 0; slot < arrival.search; slot += 1) {
        if (slots.has(slot)) continue;
        const spot = arrival.spot(slot);
        if (crowded(spot, arrival.key)) continue;
        found = { stationId: arrival.key, slot, x: spot.x, z: spot.z };
        break;
      }
    }
    if (found === null) {
      if (arrival.full === 'inside') inside.add(arrival.id);
      continue;
    }
    slots.add(found.slot);
    handed.push(found);
    posts[arrival.id] = found;
  }
  return { posts, inside };
}
