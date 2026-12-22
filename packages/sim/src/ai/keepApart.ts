/**
 * Elbow room for a directed scene.
 *
 * The household keeps apart by choosing what to use (`elbowRoom.ts`). A
 * scene has no choice in it: each raccoon is on a hand-typed mark or a
 * hand-typed path, written without the others' bodies in mind, so two of
 * them met head inside head wherever two marks came within a metre. Here
 * the whole scene is walked once, before it plays, and each raccoon is
 * given the small step aside, moment by moment, that keeps his head and his
 * trunk out of everybody else's: the one on the move goes round the one who
 * is standing, two standing share it, one on a seat stays on it, and nobody
 * is stepped into a wall or a table.
 *
 * It depends only on the scene, and at any moment only on what came before
 * (and the next breath, to even a step out), so the same second of the same scene is the same picture every time.
 */

import { STAGE_ROOM, type HeadRoom } from '@roomate/content';

/** Where a scene has put a body, before anybody has made room. */
export interface StagedBody {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  /** Radians, 0 is +z. */
  readonly facing: number;
  readonly head: HeadRoom;
  /** On a seat or a bed: others make room for him. */
  readonly held: boolean;
}

export interface StepAside {
  readonly x: number;
  readonly z: number;
}

/** Each raccoon's steps aside, one a tick from `from`. */
export interface ApartPlan {
  readonly from: number;
  readonly steps: ReadonlyMap<string, readonly StepAside[]>;
  /** The ticks at which each came on, or was cut to another spot. */
  readonly cuts: ReadonlyMap<string, ReadonlySet<number>>;
}

const NONE: StepAside = { x: 0, z: 0 };

/** One raccoon in the walk-through. */
export interface Walker {
  body: StagedBody;
  x: number;
  z: number;
  /** How readily he gives way: nothing on a seat, more on the move. */
  gives: number;
  /** Metres a second the scene is moving him, by axis. */
  vx: number;
  vz: number;
  /** Told by the scene to stand in something solid (perched on a counter): the room is no guide. */
  readonly wedged: boolean;
  /** Just come on, or cut to another spot. */
  readonly cut: boolean;
}

interface Push {
  readonly x: number;
  readonly z: number;
}

/** His trunk and his head, each a circle seen from above. */
function parts({ x, z, body }: Walker): readonly (readonly [number, number, number])[] {
  const { aheadM, besideM, radiusM } = body.head;
  const sin = Math.sin(body.facing);
  const cos = Math.cos(body.facing);
  return [
    [x, z, STAGE_ROOM.trunkM],
    [x + sin * aheadM + cos * besideM, z + cos * aheadM - sin * besideM, radiusM],
  ];
}

/** What one body must move, from the other's, to be clear of it; null when they are clear. */
function pushFrom(a: Walker, b: Walker): Push | null {
  let deepest = 0;
  let out: Push | null = null;
  for (const [ax, az, ar] of parts(a)) {
    for (const [bx, bz, br] of parts(b)) {
      const dx = ax - bx;
      const dz = az - bz;
      const gap = Math.hypot(dx, dz);
      const depth = ar + br - gap;
      if (depth <= deepest) continue;
      deepest = depth;
      /* On the very same spot there is no way out to read, so a fixed one is as good as any. */
      out = gap < 1e-6 ? { x: depth, z: 0 } : { x: (dx / gap) * depth, z: (dz / gap) * depth };
    }
  }
  if (out === null) return null;
  /* Walking at each other, they pass by the same shoulder rather than stop nose to nose. */
  const closing = Math.hypot(a.vx - b.vx, a.vz - b.vz);
  if (closing < STAGE_ROOM.passingSpeed) return out;
  const { x, z } = out;
  const lean = STAGE_ROOM.passLean;
  return { x: x - z * lean, z: z + x * lean };
}

/** Moves everybody until nobody is in anybody, or as near as the room allows. */
export function settle(walkers: readonly Walker[], free: (x: number, z: number) => boolean): void {
  for (let pass = 0; pass < STAGE_ROOM.passes; pass += 1) {
    let clear = true;
    for (let i = 0; i < walkers.length; i += 1) {
      for (let j = i + 1; j < walkers.length; j += 1) {
        const a = walkers[i];
        const b = walkers[j];
        if (a === undefined || b === undefined) continue;
        const gives = a.gives + b.gives;
        const push = gives === 0 ? null : pushFrom(a, b);
        if (push === null) continue;
        clear = false;
        const step = (w: Walker, share: number): boolean => {
          const dx = push.x * share;
          const dz = push.z * share;
          /* Along the wall if not through it. */
          const ways = [
            [w.x + dx, w.z + dz],
            [w.x + dx, w.z],
            [w.x, w.z + dz],
          ] as const;
          const way = w.wedged ? ways[0] : ways.find(([x, z]) => free(x, z));
          if (way === undefined) return false;
          [w.x, w.z] = way;
          return true;
        };
        const mine = a.gives / gives;
        const moved = mine === 0 || step(a, mine);
        const other = mine === 1 || step(b, mine - 1);
        /* Backed against a wall: the other one takes it all. */
        if (!moved && b.gives > 0) step(b, -mine);
        if (!other && a.gives > 0) step(a, 1 - mine);
      }
    }
    if (clear) return;
  }
}

/** How far a mark in the furniture is moved to get out of it, metres, and how finely. */
const OUT_M = 0.9;
const RING_M = 0.05;
const ROUND = 24;

/**
 * The nearest floor to a mark somebody typed inside a table or a wall. Of
 * two ways out he takes the one nearer where he already is, so a path over
 * the corner of a table goes round one side of it. Null when the mark is
 * deep in something, which is a scene's way of perching him on it.
 */
function onFloor(
  mark: StepAside,
  from: StepAside,
  free: (x: number, z: number) => boolean,
): StepAside | null {
  let best: StepAside | null = null;
  let least = Infinity;
  for (let far = RING_M; far <= OUT_M; far += RING_M) {
    for (let turn = 0; turn < ROUND; turn += 1) {
      const way = (turn / ROUND) * Math.PI * 2;
      const [x, z] = [mark.x + Math.sin(way) * far, mark.z + Math.cos(way) * far];
      const cost = far + Math.hypot(x - from.x, z - from.z);
      if (cost < least && free(x, z)) {
        best = { x, z };
        least = cost;
      }
    }
  }
  return best;
}

/**
 * Walks a scene through and works out who steps aside, and when. `at` is
 * where the scene has everybody at a second; anybody it leaves out is not
 * on stage. `free` says whether a raccoon can stand at a spot.
 */
export function keepApart(
  from: number,
  to: number,
  at: (t: number) => readonly StagedBody[],
  free: (x: number, z: number) => boolean = () => true,
): ApartPlan {
  const steps = new Map<string, StepAside[]>();
  const cuts = new Map<string, Set<number>>();
  const told = new Map<string, Map<number, StagedBody>>();
  const tick = 1 / STAGE_ROOM.ticksPerSecond;
  const last = new Map<string, { readonly body: StagedBody; readonly aside: StepAside }>();
  const count = Math.max(0, Math.ceil((to - from) / tick)) + 1;
  const back = Math.exp(-tick / STAGE_ROOM.returnSeconds);
  for (let n = 0; n < count; n += 1) {
    const walkers = at(from + n * tick).map((body): Walker => {
      const was = last.get(body.id);
      const moved =
        was === undefined ? Infinity : Math.hypot(body.x - was.body.x, body.z - was.body.z);
      /* A jump is a cut, not a stride: he starts again from his mark. */
      const same = moved < STAGE_ROOM.cutM && was !== undefined && !body.held;
      const aside = same ? was.aside : NONE;
      const speed = same ? moved / tick : 0;
      const drawn = { x: body.x + aside.x, z: body.z + aside.z };
      const mark = body.held || free(body.x, body.z) ? body : onFloor(body, drawn, free);
      const wedged = mark === null;
      const kept = { x: body.x + aside.x * back, z: body.z + aside.z * back };
      /* Easing back to his mark never takes him through the furniture. */
      const on = mark === null || free(kept.x, kept.z) ? kept : mark;
      return {
        body,
        x: on.x,
        z: on.z,
        gives: body.held ? 0 : speed > STAGE_ROOM.passingSpeed ? 1 : STAGE_ROOM.standingGives,
        vx: same ? (body.x - was.body.x) / tick : 0,
        vz: same ? (body.z - was.body.z) / tick : 0,
        wedged,
        cut: !same,
      };
    });
    settle(walkers, free);
    last.clear();
    for (const { body, x, z, cut } of walkers) {
      const aside = { x: x - body.x, z: z - body.z };
      last.set(body.id, { body, aside });
      let track = steps.get(body.id);
      if (track === undefined) {
        track = [];
        steps.set(body.id, track);
        cuts.set(body.id, new Set());
        told.set(body.id, new Map());
      }
      if (cut) cuts.get(body.id)?.add(n);
      if (!body.held) told.get(body.id)?.set(n, body);
      /* Nobody is anywhere before he comes on: his first step holds for the time he was away. */
      while (track.length < n) track.push(aside);
      track.push(aside);
    }
  }
  const eased = [...steps].map(([id, track]) => {
    const marks = told.get(id);
    /* Evened out, a step may cut a corner: there he keeps the one that has floor under it. */
    const smooth = ease(track, cuts.get(id)).map((aside, n) => {
      const mark = marks?.get(n);
      if (mark === undefined || free(mark.x + aside.x, mark.z + aside.z)) return aside;
      return track[n] ?? aside;
    });
    return [id, smooth] as const;
  });
  return { from, steps: new Map(eased), cuts };
}

/** A track evened out over the moments either side, never across a cut. */
function ease(track: readonly StepAside[], cuts: ReadonlySet<number> | undefined): StepAside[] {
  const reach = STAGE_ROOM.easeTicks;
  return track.map((here, n) => {
    let { x, z } = here;
    let count = 1;
    for (const way of [-1, 1]) {
      for (let k = 1; k <= reach; k += 1) {
        const i = n + way * k;
        const one = track[i];
        if (one === undefined || cuts?.has(way > 0 ? i : i + 1) === true) break;
        x += one.x;
        z += one.z;
        count += 1;
      }
    }
    return { x: x / count, z: z / count };
  });
}

/** How far aside a raccoon has stepped at a second of the scene. */
export function stepAside(plan: ApartPlan, id: string, t: number): StepAside {
  const track = plan.steps.get(id);
  if (track === undefined || track.length === 0) return NONE;
  const n = Math.min(track.length - 1, Math.max(0, (t - plan.from) * STAGE_ROOM.ticksPerSecond));
  const low = Math.floor(n);
  const a = track[low] ?? NONE;
  const b = track[low + 1] ?? a;
  /* Across a cut there is nothing to ease between. */
  if (plan.cuts.get(id)?.has(low + 1) === true) return a;
  return { x: a.x + (b.x - a.x) * (n - low), z: a.z + (b.z - a.z) * (n - low) };
}
