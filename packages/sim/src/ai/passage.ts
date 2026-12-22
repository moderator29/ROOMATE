/**
 * One at a time where two bodies do not fit.
 *
 * The flat's corridor is 0.9 m clear and two raccoons abreast are wider than
 * that, so two who met in it either went through each other or put an ear
 * through the wall. Whoever came into it second gives way: he steps into the
 * nearest doorway off it, waits there facing the other until he is by, and
 * then goes on. Nobody goes in at all while somebody is coming out past the
 * door. The player is never asked to give way: the household does it for him.
 * Nobody waits for long, so a body standing about in the corridor holds
 * nobody up all evening.
 */

import { AI, MOVEMENT, type InteriorDef, type InteriorRoomDef } from '@roomate/content';
import { isWalkable, type Obstacles } from '../world/collision.js';
import type { Agent } from './types.js';
import type { Point } from './navigate.js';

const P = AI.passage;

/** Somebody he has made way for, and where he is doing it. */
export interface GivingWay {
  readonly toId: string;
  /** The floor off the passage where he waits. */
  readonly spot: Point;
  /** The middle of the passage at his doorway, which he goes back by; null when he never went in. */
  readonly door: Point | null;
  /** The way is clear and he is stepping back into the middle of it. */
  readonly leaving: boolean;
  /** Which side of that spot the other was on along the passage: he is by once he is on the other. */
  readonly side: 1 | -1;
  readonly waitedMinutes: number;
  /** He has waited long enough, and goes on by whoever is still there for the rest of this walk. */
  readonly over: boolean;
}

/** Anybody on the move who might be met: a roommate walking, or the player. */
export interface Walker extends Point {
  readonly id: string;
  /** Where he is making for next; null for the player, whose mind nobody can read. */
  readonly heading: Point | null;
  /** The rest of his way after that, so nobody waits for him in it. */
  readonly onward: readonly Point[];
  /** Sim minutes he has been in the passage. */
  readonly passageMinutes: number;
  /** Already out of the way for somebody. */
  readonly aside: boolean;
}

interface Passage {
  readonly alongX: boolean;
  /** Its two ends along, and its two walls across. */
  readonly from: number;
  readonly to: number;
  readonly near: number;
  readonly far: number;
}

interface Recess {
  /** The doorway's middle, on the passage's own line. */
  readonly door: Point;
  readonly spot: Point;
}

function passageOf({ x: [x0, x1], z: [z0, z1] }: InteriorRoomDef): Passage | null {
  const alongX = x1 - x0 > z1 - z0;
  const [from, to, near, far] = alongX ? [x0, x1, z0, z1] : [z0, z1, x0, x1];
  if (far - near > P.narrowM || to - from < P.longM) return null;
  return { alongX, from, to, near, far };
}

const along = (p: Passage, at: Point): number => (p.alongX ? at.x : at.z);
const across = (p: Passage, at: Point): number => (p.alongX ? at.z : at.x);
const place = (p: Passage, a: number, c: number): Point =>
  p.alongX ? { x: a, z: c } : { x: c, z: a };
const isIn = (p: Passage, at: Point): boolean =>
  along(p, at) > p.from && along(p, at) < p.to && across(p, at) > p.near && across(p, at) < p.far;

/** The doorways off a passage with floor beyond them to stand on. */
function recessesOf(p: Passage, interior: InteriorDef, obstacles: Obstacles): readonly Recess[] {
  const middle = (p.near + p.far) / 2;
  return interior.walls.flatMap(({ from: [x1, z1], to: [x2, z2], openings = [] }) => {
    const wallAlongX = Math.abs(x2 - x1) > Math.abs(z2 - z1);
    if (wallAlongX !== p.alongX) return [];
    const line = wallAlongX ? z1 : x1;
    const out = Math.abs(line - p.near) < 0.1 ? -1 : Math.abs(line - p.far) < 0.1 ? 1 : 0;
    if (out === 0) return [];
    const start = wallAlongX ? Math.min(x1, x2) : Math.min(z1, z2);
    return openings.flatMap(({ at }) => {
      const spot = place(p, start + at, line + out * P.recessM);
      if (!isWalkable(spot.x, spot.z, MOVEMENT.radius, obstacles)) return [];
      return [{ door: place(p, start + at, middle), spot }];
    });
  });
}

const CACHE = new WeakMap<Obstacles, readonly { p: Passage; recesses: readonly Recess[] }[]>();

function passagesIn(
  interior: InteriorDef,
  obstacles: Obstacles,
): readonly { p: Passage; recesses: readonly Recess[] }[] {
  const known = CACHE.get(obstacles);
  if (known !== undefined) return known;
  const found = interior.rooms.flatMap((room) => {
    const p = passageOf(room);
    return p === null ? [] : [{ p, recesses: recessesOf(p, interior, obstacles) }];
  });
  CACHE.set(obstacles, found);
  return found;
}

/** Whether he is in a place too narrow for two. */
export function inPassage(interior: InteriorDef, obstacles: Obstacles, at: Point): boolean {
  return passagesIn(interior, obstacles).some(({ p }) => isIn(p, at));
}

const sign = (n: number): 1 | -1 => (n < 0 ? -1 : 1);

/** Whether the other one is coming at him along the passage, from the side he is on. */
function comesAt(p: Passage, me: number, other: Walker): boolean {
  if (other.heading === null) return true;
  const goes = along(p, other.heading) - along(p, other);
  return Math.abs(goes) > 0.1 && sign(goes) === sign(me - along(p, other));
}

/** How near his way comes to a spot. */
function passesAt({ x, z, heading, onward }: Walker, spot: Point): number {
  const way = [{ x, z }, ...(heading === null ? [] : [heading]), ...onward];
  let least = Infinity;
  way.forEach((a, i) => {
    const b = way[i + 1] ?? a;
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const long = dx * dx + dz * dz;
    const u = long === 0 ? 0 : ((spot.x - a.x) * dx + (spot.z - a.z) * dz) / long;
    const k = Math.min(1, Math.max(0, u));
    least = Math.min(least, Math.hypot(a.x + dx * k - spot.x, a.z + dz * k - spot.z));
  });
  return least;
}

/** Whom he should give way to now, and where; null when his way is clear. */
export function givesWayTo(
  agent: Pick<Agent, 'id' | 'mover' | 'passageMinutes'>,
  heading: Point,
  walkers: readonly Walker[],
  interior: InteriorDef,
  obstacles: Obstacles,
): GivingWay | null {
  const at = agent.mover;
  for (const { p, recesses } of passagesIn(interior, obstacles)) {
    const here = along(p, at);
    const inside = isIn(p, at);
    const goes = along(p, heading) - here;
    if (!inside && !isIn(p, heading)) continue;
    for (const other of walkers) {
      if (other.aside || !isIn(p, other)) continue;
      const there = along(p, other);
      const gap = Math.abs(there - here);
      if (!inside) {
        /* At the door: he lets whoever is at it go by before he goes in. */
        const atDoor = Math.abs(across(p, at) - (p.near + p.far) / 2) < P.recessM + P.atDoorM;
        if (!atDoor || gap > P.crossM || (gap > 0.3 && !comesAt(p, here, other))) continue;
        return {
          toId: other.id,
          spot: { x: at.x, z: at.z },
          side: sign(there - here),
          door: null,
          leaving: false,
          waitedMinutes: 0,
          over: false,
        };
      }
      const ahead = Math.abs(goes) > 0.1 && sign(goes) === sign(there - here);
      if (gap > P.seesM || !ahead || !comesAt(p, here, other)) continue;
      const first =
        other.heading !== null &&
        (agent.passageMinutes > other.passageMinutes ||
          (agent.passageMinutes === other.passageMinutes && agent.id < other.id));
      if (first) continue;
      const side = sign(there - here);
      let best: Recess | null = null;
      let least = Infinity;
      for (const recess of recesses) {
        const off = (along(p, recess.door) - here) * side;
        /* Towards the other one only as far as he is sure to get there first. */
        if (off > gap * P.shareAhead || Math.abs(off) >= least) continue;
        /* Not in the doorway the other one is making for. */
        if (passesAt(other, recess.spot) < P.clearM) continue;
        best = recess;
        least = Math.abs(off);
      }
      if (best !== null)
        return {
          toId: other.id,
          spot: best.spot,
          side,
          door: best.door,
          leaving: false,
          waitedMinutes: 0,
          over: false,
        };
    }
  }
  return null;
}

/** Whether the one he made way for is by, or gone. */
export function wayIsClear(
  giving: GivingWay,
  walkers: readonly Walker[],
  interior: InteriorDef,
  obstacles: Obstacles,
): boolean {
  const other = walkers.find(({ id }) => id === giving.toId);
  if (other === undefined || other.aside) return true;
  return passagesIn(interior, obstacles).every(({ p }) => {
    if (!isIn(p, other)) return true;
    const past = (along(p, other) - along(p, giving.spot)) * -giving.side;
    return past > P.crossM;
  });
}

/** Where to walk next to get to the spot he waits at: to its doorway, then in. */
export function towardsRecess(
  giving: GivingWay,
  at: Point,
  interior: InteriorDef,
  obstacles: Obstacles,
): Point | null {
  if (Math.hypot(giving.spot.x - at.x, giving.spot.z - at.z) < P.arrivedM) return null;
  const passage = passagesIn(interior, obstacles).find(({ p }) => isIn(p, at));
  if (passage === undefined) return giving.spot;
  const { p } = passage;
  if (Math.abs(along(p, giving.spot) - along(p, at)) < 0.12) return giving.spot;
  return place(p, along(p, giving.spot), (p.near + p.far) / 2);
}
