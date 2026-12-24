/**
 * The lens and what stands on the street between it and him.
 *
 * Posts, signs, traffic lights, trunks, cars and shop fronts are solid and
 * never fade, so the lens has to be to one side of them when he runs past.
 * It looks ahead along the way he goes: every place it could stand, to the
 * left and right and a little closer, is weighed for each moment of the next
 * second or two, and it takes the calmest way through (the cheapest path,
 * found from the far end back). So it starts to move before anything covers
 * him, one long slide clears a whole row of posts, and it goes back behind
 * him only once there is nothing left to go round.
 *
 * Plain numbers and no allocation once it runs, so a test can run him down
 * both pavements.
 */

import { CAMERA_STREET, CAMERA_SUBJECT } from '@roomate/content';
import type { CameraBlocker } from '@roomate/world';
import { easeTo, type Turning } from '../cameraFraming.ts';
import type { SolidBox } from './clearance.ts';

const T = CAMERA_STREET.things;
const DEG = Math.PI / 180;
/** The places weighed: to the sides, and each of those a little closer. */
const SIDES = Math.round((T.widest * 2) / T.step) + 1;
const PLACES = SIDES * 2;
const MIDDLE = (SIDES - 1) / 2;

/** Him as the lens sees him: half as wide as this and this tall, in metres. */
export const STREET_BODY = { half: 0.3, tall: CAMERA_SUBJECT.height - 0.06 } as const;

export interface StreetAsk {
  /** Him, on the ground. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** The point the lens follows, and the way from there to where it would stand with nothing in the way. */
  readonly offsetX: number;
  readonly offsetY: number;
  readonly offsetZ: number;
  readonly lookX: number;
  readonly lookY: number;
  readonly lookZ: number;
  /** Where the lens was drawn last. */
  readonly eyeX: number;
  readonly eyeZ: number;
  /** Half the picture's width and height, as tangents. */
  readonly halfWide: number;
  readonly halfTall: number;
  /** The camera is in his own hands, or something else has it: nothing is planned. */
  readonly his: boolean;
  readonly seconds: number;
  /** Put down here this frame. */
  readonly placed: boolean;
}

export interface StreetAside {
  /** How far round it stands, in degrees, and its reach as a share, both eased. */
  readonly turn: Turning;
  readonly reach: Turning;
  /** The place it is on its way to, one of `PLACES`. */
  goes: number;
  since: number;
  /** His pace, evened out, and where he was. */
  paceX: number;
  paceZ: number;
  x: number;
  z: number;
  /** How far the drawn lens trails the place it is asked to be. */
  trailX: number;
  trailZ: number;
  /** The way he went last, level and a metre long: it stays when he stops. */
  wayX: number;
  wayZ: number;
  /** The post it is going by, and the side it took. */
  post: SolidBox | null;
  side: number;
  fresh: boolean;
  /** The answer: the way from the point it follows to the lens. */
  readonly offset: { x: number; y: number; z: number };
}

export function newAside(): StreetAside {
  return {
    turn: { at: 0, speed: 0 },
    reach: { at: 1, speed: 0 },
    goes: MIDDLE,
    since: 0,
    paceX: 0,
    paceZ: 0,
    x: 0,
    z: 0,
    trailX: 0,
    trailZ: 0,
    wayX: 0,
    wayZ: 0,
    post: null,
    side: 1,
    fresh: true,
    offset: { x: 0, y: 0, z: 0 },
  };
}

/* What is near enough to matter this time. Reused. */
const near: SolidBox[] = [];
const walls: CameraBlocker[] = [];
const later = new Float32Array(PLACES);
const sooner = new Float32Array(PLACES);

const NOTHING: readonly SolidBox[] = [];

/** Adds everything within `within` metres of the stretch he is about to run. */
function gatherThings(
  things: readonly SolidBox[],
  x: number,
  z: number,
  aheadX: number,
  aheadZ: number,
  within: number,
): void {
  const long = aheadX * aheadX + aheadZ * aheadZ;
  for (let i = 0; i < things.length; i += 1) {
    const box = things[i];
    if (box === undefined) continue;
    const dx = box.x - x;
    const dz = box.z - z;
    const t = long < 1e-6 ? 0 : Math.min(1, Math.max(0, (dx * aheadX + dz * aheadZ) / long));
    const reach = within + box.halfWidth + box.halfDepth;
    if (Math.abs(dx - aheadX * t) < reach && Math.abs(dz - aheadZ * t) < reach && box.off !== true)
      near.push(box);
  }
}

/** What starts higher than this is over the lens on any street, in metres. */
const OVERHEAD_M = 4;

/** One box of a building inside another, a hand's breadth in or out: the frames round its glass, the floors of a tower. */
const holds = (other: CameraBlocker, wall: CameraBlocker): boolean =>
  wall.minX > other.minX - 0.1 &&
  wall.maxX < other.maxX + 0.1 &&
  wall.minZ > other.minZ - 0.1 &&
  wall.maxZ < other.maxZ + 0.1 &&
  Math.min(wall.top, OVERHEAD_M) <= other.top &&
  (wall.base ?? 0) >= (other.base ?? 0);

function gatherWalls(
  blockers: readonly CameraBlocker[],
  x: number,
  z: number,
  within: number,
): void {
  walls.length = 0;
  for (let i = 0; i < blockers.length; i += 1) {
    const wall = blockers[i];
    if (wall === undefined || wall.top < 2 || (wall.base ?? 0) > OVERHEAD_M) continue;
    if (
      x > wall.minX - within &&
      x < wall.maxX + within &&
      z > wall.minZ - within &&
      z < wall.maxZ + within &&
      !walls.some((other) => holds(other, wall))
    )
      walls.push(wall);
  }
}

const overlap = (low: number, high: number, half: number): number =>
  Math.max(0, Math.min(high, half) - Math.max(low, -half));

/** How far a spot is from a building, in metres; under nought inside it. */
function airOf(wall: CameraBlocker, x: number, z: number): number {
  const dx = Math.max(wall.minX - x, x - wall.maxX);
  const dz = Math.max(wall.minZ - z, z - wall.maxZ);
  return dx > 0 && dz > 0 ? Math.hypot(dx, dz) : Math.max(dx, dz);
}

/** A wall to a lens at that height: not a roof it is over, nor a canopy it is under. */
const stops = (wall: CameraBlocker, y: number): boolean =>
  y < wall.top + 0.3 && y > (wall.base ?? 0) - 0.3;

/** The least air the lens keeps from a wall whatever happens, in metres, and how finely the way out is walked. */
const NET = { air: 0.15, steps: 24 } as const;

/**
 * The last word on walls, after every ease: never in one, nor behind one. The
 * plan stands well off them by itself, so this is hardly ever needed. It is
 * walked out from him: the point the lens looks at can be past the wall he
 * runs along.
 */
export function outOfWalls(
  blockers: readonly CameraBlocker[],
  x: number,
  y: number,
  z: number,
  eye: { x: number; y: number; z: number },
): void {
  const dx = eye.x - x;
  const dy = eye.y - y;
  const dz = eye.z - z;
  gatherWalls(blockers, x, z, Math.hypot(dx, dz) + 1);
  for (let k = 1; k <= NET.steps; k += 1) {
    const t = k / NET.steps;
    for (let i = 0; i < walls.length; i += 1) {
      const wall = walls[i];
      if (wall === undefined || !stops(wall, y + dy * t)) continue;
      const least = Math.min(NET.air, airOf(wall, x, z) - 0.02);
      if (airOf(wall, x + dx * t, z + dz * t) >= least) continue;
      const clear = Math.max(1, k - 1) / NET.steps;
      eye.x = x + dx * clear;
      eye.y = y + dy * clear;
      eye.z = z + dz * clear;
      return;
    }
  }
}

/**
 * How much of the way from him to the lens is clear of vehicles, 0 to 1: the
 * plan goes round one, but the player may have turned the lens into a van, or
 * a van may pull up over it.
 */
export function clearOfVehicles(
  vehicles: readonly SolidBox[],
  x: number,
  y: number,
  z: number,
  eye: { readonly x: number; readonly y: number; readonly z: number },
): number {
  let clear = 1;
  for (const box of vehicles) {
    const gap = (px: number, pz: number): number => {
      const dx = px - box.x;
      const dz = pz - box.z;
      return Math.max(
        Math.abs(dx * box.cos - dz * box.sin) - box.halfWidth,
        Math.abs(dx * box.sin + dz * box.cos) - box.halfDepth,
      );
    };
    const his = gap(x, z);
    /* On his way out of this one: it is round him, not in the way. */
    if (his < 0) continue;
    /* As near as he stands to it himself is near enough for the lens. */
    const least = Math.min(NET.air, his - 0.02);
    for (let k = 1; k <= NET.steps && k / NET.steps <= clear; k += 1) {
      const t = k / NET.steps;
      if (y + (eye.y - y) * t > box.top + NET.air) continue;
      if (gap(x + (eye.x - x) * t, z + (eye.z - z) * t) >= least) continue;
      clear = Math.max(1, k - 1) / NET.steps;
      break;
    }
  }
  return clear;
}

/**
 * A hand's breadth off every post the lens itself goes by, where the plan came
 * nearer than it meant to: it steps aside before it, and back after. The step
 * grows and goes with how far off the post is, so there is nothing to jump,
 * and the side it takes it keeps until it is past.
 */
export function offPosts(state: StreetAside, eye: { x: number; y: number; z: number }): void {
  const { wayX, wayZ, post } = state;
  if (wayX === 0 && wayZ === 0) return;
  let held: SolidBox | null = null;
  for (let i = 0; i < near.length; i += 1) {
    const box = near[i];
    if (box === undefined || Math.max(box.halfWidth, box.halfDepth) > T.post.widest) continue;
    if (eye.y > box.top + T.post.clear || eye.y < box.base - T.post.clear) continue;
    const dx = eye.x - box.x;
    const dz = eye.z - box.z;
    const c = Math.abs(box.cos * wayX - box.sin * wayZ);
    const s = Math.abs(box.sin * wayX + box.cos * wayZ);
    const along = Math.abs(dx * wayX + dz * wayZ) - c * box.halfWidth - s * box.halfDepth;
    if (along >= T.post.over) continue;
    const across = dx * wayZ - dz * wayX;
    const share = 1 - Math.max(0, along) / T.post.over;
    const needs =
      (s * box.halfWidth + c * box.halfDepth + T.post.clear) * share * share * (3 - 2 * share);
    /* A pole and what hangs on it are one thing to go by. */
    const same = post !== null && Math.abs(post.x - box.x) < 0.5 && Math.abs(post.z - box.z) < 0.5;
    const side = same ? state.side : across < 0 ? -1 : 1;
    if (across * side >= needs) continue;
    held = box;
    state.side = side;
    const by = needs * side - across;
    eye.x += wayZ * by;
    eye.z -= wayX * by;
  }
  state.post = held;
}

/** What it costs to stand at a spot with him at another. */
function costOf(
  hx: number,
  hy: number,
  hz: number,
  ex: number,
  ey: number,
  ez: number,
  halfWide: number,
  halfTall: number,
  /* Half the way he goes in one step. */
  goX: number,
  goZ: number,
): number {
  const go = Math.max(1e-6, goX * goX + goZ * goZ);
  const far = Math.max(0.5, Math.hypot(ex - hx, ez - hz));
  /* Out from him to the lens, and to its side. */
  const ux = (ex - hx) / far;
  const uz = (ez - hz) / far;
  let him = 0;
  let picture = 0;
  let touched = 0;
  for (let i = 0; i < near.length; i += 1) {
    const box = near[i];
    if (box === undefined) continue;
    const rx = box.x - hx;
    const rz = box.z - hz;
    const along = rx * ux + rz * uz;
    const spread = box.halfWidth + box.halfDepth;
    if (ey < box.top + T.touch && ey > box.base - T.touch) {
      /* As near as it comes on the whole of this step, not only at the end of it. */
      const past = Math.max(-1, Math.min(1, ((ex - box.x) * goX + (ez - box.z) * goZ) / go));
      const lx = ex - box.x - goX * past;
      const lz = ez - box.z - goZ * past;
      const gap = Math.max(
        Math.abs(lx * box.cos - lz * box.sin) - box.halfWidth,
        Math.abs(lx * box.sin + lz * box.cos) - box.halfDepth,
      );
      if (gap < T.touch) touched = Math.max(touched, Math.min(1, 1 - gap / T.touch));
    }
    if (along + spread <= 0.05 || along - spread >= far) continue;
    const side = rx * uz - rz * ux;
    if (Math.abs(side) - spread > far * halfWide) continue;
    const c = box.cos * ux - box.sin * uz;
    const s = box.sin * ux + box.cos * uz;
    const halfAlong = Math.abs(c) * box.halfWidth + Math.abs(s) * box.halfDepth;
    const halfSide = Math.abs(s) * box.halfWidth + Math.abs(c) * box.halfDepth;
    const from = Math.max(0.05, along - halfAlong);
    const to = Math.min(far - 0.12, along + halfAlong);
    if (from >= to && !(halfAlong < 0.2 && along > 0.05 && along < far)) continue;
    const low = side - halfSide;
    const high = side + halfSide;
    /* Its shadow on him, thrown from the lens: from its near side and its far side. */
    const a = far / (far - Math.min(from, far - 0.12));
    const b = far / (far - Math.max(from, to));
    const wide =
      overlap(Math.min(low * a, low * b), Math.max(high * a, high * b), STREET_BODY.half) /
      (2 * STREET_BODY.half);
    const middle = hy + STREET_BODY.tall / 2;
    if (wide > 0) {
      const top = Math.max(ey + (box.top - ey) * a, ey + (box.top - ey) * b) - middle;
      const base = Math.min(ey + (box.base - ey) * a, ey + (box.base - ey) * b) - middle;
      him += (wide * overlap(base, top, STREET_BODY.tall / 2)) / STREET_BODY.tall;
    }
    /* How much of the glass it takes. */
    const depth = Math.max(0.12, far - Math.max(from, to));
    const across = overlap(low / depth, high / depth, halfWide) / (2 * halfWide);
    if (across > 0.04) {
      const tilt = (ey - middle) / far;
      const up =
        overlap((box.base - ey) / depth + tilt, (box.top - ey) / depth + tilt, halfTall) /
        (2 * halfTall);
      picture += across * up;
    }
  }
  const { cost } = T;
  him = Math.min(1, him);
  let sum =
    cost.him * him * (0.3 + him) +
    cost.picture * Math.min(1, picture) ** 2 * 4 +
    cost.touch * touched;
  let front = Number.POSITIVE_INFINITY;
  for (let i = 0; i < walls.length; i += 1) {
    const wall = walls[i];
    if (wall === undefined || !stops(wall, ey)) continue;
    const air = airOf(wall, ex, ez);
    if (air < front) front = air;
    /* The way between them clear of the wall too, but for as near as he stands to it himself. */
    const least = Math.min(T.wall, airOf(wall, hx, hz) - 0.02);
    for (let k = 1; k <= 7; k += 1) {
      const t = k / 8;
      if (airOf(wall, hx + (ex - hx) * t, hz + (ez - hz) * t) < least * t) sum += cost.wall / 7;
    }
  }
  if (front < T.front) sum += cost.front * ((T.front - front) / T.front) ** 2;
  if (front < T.wall) sum += cost.wall * (1 + T.wall - front);
  return sum;
}

/** Where it goes next: the first step of the cheapest way through the next moments. */
function plan(state: StreetAside, ask: StreetAsk, steps: number, base: number): number {
  const { x, y, z, lookX, lookY, lookZ, offsetX, offsetY, offsetZ, halfWide, halfTall } = ask;
  const eyeY = lookY + offsetY;
  const { cost } = T;
  const goX = (state.paceX * T.stepS) / 2;
  const goZ = (state.paceZ * T.stepS) / 2;
  later.fill(0);
  let best = state.goes;
  for (let step = steps; step >= 0; step -= 1) {
    /* The ease is on its way for a while: a place is where it stands a little after it is asked for. */
    const t = step === 0 ? 0 : step * T.stepS + (T.settleMs / 1000) * 0.5;
    const hx = x + state.paceX * t;
    const hz = z + state.paceZ * t;
    if (step === 0) break;
    for (let i = 0; i < PLACES; i += 1) {
      const side = i % SIDES;
      const round = (side - MIDDLE) * T.step;
      const close = i >= SIDES ? T.closer : 1;
      const s = Math.sin(round * DEG);
      const c = Math.cos(round * DEG);
      const ex = hx + lookX - x + (offsetX * c + offsetZ * s) * close * base + state.trailX;
      const ez = hz + lookZ - z + (offsetZ * c - offsetX * s) * close * base + state.trailZ;
      let next = Number.POSITIVE_INFINITY;
      for (let turn = -1; turn <= 1; turn += 1) {
        const to = side + turn;
        if (to < 0 || to >= SIDES) continue;
        const move = turn * turn * cost.move;
        const same = (later[to + (i >= SIDES ? SIDES : 0)] ?? 0) + move;
        const other = (later[to + (i >= SIDES ? 0 : SIDES)] ?? 0) + move + cost.closer;
        next = Math.min(next, same, other);
      }
      sooner[i] =
        (step === steps ? 0 : next) +
        costOf(hx, y, hz, ex, eyeY, ez, halfWide, halfTall, goX, goZ) +
        cost.aside * (round / T.widest) ** 2 +
        (i >= SIDES ? cost.closer : 0);
    }
    later.set(sooner);
  }
  /* From the place it is going to now, one step at most. */
  let least = Number.POSITIVE_INFINITY;
  const side = state.goes % SIDES;
  const was = state.goes >= SIDES;
  for (let turn = -1; turn <= 1; turn += 1) {
    const to = side + turn;
    if (to < 0 || to >= SIDES) continue;
    for (let k = 0; k < 2; k += 1) {
      const sum =
        (later[to + k * SIDES] ?? 0) +
        turn * turn * cost.move +
        ((k === 1) === was ? 0 : cost.closer);
      if (sum < least - 1e-6) {
        least = sum;
        best = to + k * SIDES;
      }
    }
  }
  return best;
}

/** Whether he is seen well enough from where the lens is now. */
function standsWell(state: StreetAside, ask: StreetAsk): boolean {
  const { x, y, z, lookX, lookY, lookZ, halfWide, halfTall } = ask;
  const { offset } = state;
  const seen = costOf(
    x,
    y,
    z,
    lookX + offset.x,
    lookY + offset.y,
    lookZ + offset.z,
    halfWide,
    halfTall,
    0,
    0,
  );
  return seen < T.stands.cost;
}

/** One frame. Fills `state.offset`. */
export function stepAside(
  state: StreetAside,
  things: readonly SolidBox[],
  blockers: readonly CameraBlocker[],
  ask: StreetAsk,
  /** The vehicles standing still just now: at the kerb, or at a light. */
  vehicles: readonly SolidBox[] = NOTHING,
): void {
  const { seconds, x, z, offsetX, offsetY, offsetZ, lookX, lookZ } = ask;
  const start = state.fresh || ask.placed;
  if (start) {
    state.fresh = false;
    state.paceX = 0;
    state.paceZ = 0;
    state.trailX = 0;
    state.trailZ = 0;
    state.goes = MIDDLE;
    state.since = 0;
    state.wayX = 0;
    state.wayZ = 0;
    state.post = null;
  } else if (seconds > 0) {
    const keep = Math.exp(-seconds / 0.2);
    state.paceX = state.paceX * keep + ((x - state.x) / seconds) * (1 - keep);
    state.paceZ = state.paceZ * keep + ((z - state.z) / seconds) * (1 - keep);
    const pace = Math.hypot(state.paceX, state.paceZ);
    if (pace > T.stands.pace) {
      state.wayX = state.paceX / pace;
      state.wayZ = state.paceZ / pace;
    }
    /* What the eases behind this one leave the lens short of, as it was last drawn. */
    state.trailX = state.trailX * keep + (ask.eyeX - lookX - state.offset.x) * (1 - keep);
    state.trailZ = state.trailZ * keep + (ask.eyeZ - lookZ - state.offset.z) * (1 - keep);
  }
  state.x = x;
  state.z = z;
  const reach = Math.hypot(offsetX, offsetZ);
  /* How far it falls behind at a run is taken off the arm, so he stays the size he is. */
  const outX = offsetX / Math.max(reach, 1e-3);
  const outZ = offsetZ / Math.max(reach, 1e-3);
  const behind = (lookX - x + state.trailX) * outX + (lookZ - z + state.trailZ) * outZ;
  const base = Math.min(1, Math.max(T.closer, (T.furthest - behind) / Math.max(reach, 1e-3)));

  if (!ask.his) {
    state.since += seconds;
    if (start || state.since >= T.stepS) {
      state.since = start ? 0 : Math.min(T.stepS, state.since - T.stepS);
      const pace = Math.hypot(state.paceX, state.paceZ);
      const soon = T.stepS * T.steps;
      near.length = 0;
      gatherThings(things, x, z, state.paceX * soon, state.paceZ * soon, reach + 0.6);
      gatherThings(vehicles, x, z, state.paceX * soon, state.paceZ * soon, reach + 0.6);
      gatherWalls(blockers, x, z, reach + 2 + pace * soon);
      /* While he stands the lens stands, but for something between them. */
      const stays = !start && pace < T.stands.pace && standsWell(state, ask);
      /* Put down somewhere, it is there at once: as many steps as it takes to stand still. */
      const settle = start ? SIDES : stays ? 0 : 1;
      for (let k = 0; k < settle; k += 1) {
        const goes = plan(state, ask, T.steps, base);
        if (goes === state.goes) break;
        state.goes = goes;
      }
    }
    const round = ((state.goes % SIDES) - MIDDLE) * T.step;
    const close = (state.goes >= SIDES ? T.closer : 1) * base;
    if (start) {
      state.turn.at = round;
      state.turn.speed = 0;
      state.reach.at = close;
      state.reach.speed = 0;
    } else {
      easeTo(state.turn, round, T.settleMs, seconds);
      easeTo(state.reach, close, T.settleMs, seconds);
    }
  }
  const s = Math.sin(state.turn.at * DEG);
  const c = Math.cos(state.turn.at * DEG);
  const { offset } = state;
  offset.x = (offsetX * c + offsetZ * s) * state.reach.at;
  offset.y = offsetY;
  offset.z = (offsetZ * c - offsetX * s) * state.reach.at;
}
