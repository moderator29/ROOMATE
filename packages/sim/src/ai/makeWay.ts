/**
 * Elbow room for bodies on the move in live play.
 *
 * The household asks for room only where it is going to use something
 * (`elbowRoom.ts`), and walks there as if it were alone: two roommates who
 * met in the corridor walked through each other, and the player walked
 * through anybody. The same rule that keeps a staged scene apart
 * (`keepApart.ts`) runs here a moment at a time. Where the simulation has a
 * raccoon does not change; what he is given is the step aside he is drawn
 * at, so nobody can be shut in by a body and every device agrees on who is
 * where.
 */

import { STAGE_ROOM } from '@roomate/content';
import { settle, type StagedBody, type StepAside, type Walker } from './keepApart.js';

interface Way {
  readonly body: StagedBody;
  /** The step aside he is drawn at, on his feet; on a seat, only what is left of it. */
  readonly aside: StepAside;
}

/** Everybody here and the step aside each is taking, by id. */
export type WayState = ReadonlyMap<string, Way>;

export const NO_WAY: WayState = new Map();

const NONE: StepAside = { x: 0, z: 0 };

/** The way he was, or nothing when he has just come in or been put somewhere else. */
function wayOf(state: WayState, body: StagedBody): Way | undefined {
  const was = state.get(body.id);
  if (was === undefined || body.held) return undefined;
  return Math.hypot(body.x - was.body.x, body.z - was.body.z) < STAGE_ROOM.cutM ? was : undefined;
}

/** How finely he feels for the wall, metres. */
const PACE_M = 0.02;
/** How much more room the far side must have before he goes round that way, metres. */
const CHANGE_SIDES_M = 0.12;

interface Going {
  readonly body: StagedBody;
  readonly vx: number;
  readonly vz: number;
  /** The step aside he is after, as worked out so far. */
  want: StepAside;
}

type Free = (x: number, z: number) => boolean;

function givesOf({ body, vx, vz }: Going): number {
  if (body.held) return 0;
  return Math.hypot(vx, vz) > STAGE_ROOM.passingSpeed ? 1 : STAGE_ROOM.standingGives;
}

/** Only as far aside as there is floor: past a doorway he stepped into, the wall comes back. */
function withinWalls(body: StagedBody, aside: StepAside, free: Free): StepAside {
  if (!free(body.x, body.z)) return aside;
  for (let keep = 1; keep > 0; keep -= 0.05) {
    const less = { x: aside.x * keep, z: aside.z * keep };
    if (free(body.x + less.x, body.z + less.z)) return less;
  }
  return NONE;
}

/** Him where he is, with the step aside he is after. */
function walkerOf(going: Going, free: Free): Walker {
  const { body } = going;
  const wedged = !free(body.x, body.z);
  const want = withinWalls(body, going.want, free);
  const on = { x: body.x + want.x, z: body.z + want.z };
  const head = { ...body.head, radiusM: body.head.radiusM - STAGE_ROOM.earM };
  return {
    body: { ...body, head },
    ...on,
    gives: givesOf(going),
    vx: 0,
    vz: 0,
    wedged,
    cut: false,
  };
}

/** The widest two bodies are, shoulder to shoulder. */
function abreast(a: StagedBody, b: StagedBody): number {
  const wide = ({ head }: StagedBody): number =>
    Math.max(STAGE_ROOM.trunkM, head.radiusM + Math.abs(head.besideM));
  return wide(a) + wide(b);
}

/**
 * Two who are about to meet start round each other before they do, each on
 * the side he is already nearer, and to his own left when they are dead
 * in line. If the wall is on that side, the other gives the whole of it.
 */
function passBy(a: Going, b: Going, free: Free): void {
  const gives = givesOf(a) + givesOf(b);
  const [vx, vz] = [a.vx - b.vx, a.vz - b.vz];
  const closing = Math.hypot(vx, vz);
  if (gives === 0 || closing < STAGE_ROOM.passingSpeed) return;
  const px = a.body.x + a.want.x - b.body.x - b.want.x;
  const pz = a.body.z + a.want.z - b.body.z - b.want.z;
  const meet = -(px * vx + pz * vz) / (closing * closing);
  if (meet < 0 || meet > STAGE_ROOM.foresightSeconds) return;
  /* Across the way they are closing, to the left of it is less than nought. */
  const [nx, nz] = [-vz / closing, vx / closing];
  const lateral = px * nx + pz * nz;
  const missing = abreast(a.body, b.body) - Math.abs(lateral);
  if (missing <= 0) return;
  const near = lateral > 0.02 ? 1 : -1;
  const mine = givesOf(a) / gives;
  /* How far each can go to a side before the wall, up to all that is missing. */
  const room = (who: Going, side: number, most: number): number => {
    if (givesOf(who) === 0) return 0;
    const [x, z] = [
      who.body.x + who.vx * meet + who.want.x,
      who.body.z + who.vz * meet + who.want.z,
    ];
    let far = 0;
    while (far < most && free(x + nx * side * (far + PACE_M), z + nz * side * (far + PACE_M)))
      far += PACE_M;
    return Math.min(far, most);
  };
  const sides = [near, -near].map((side) => {
    const whole = side === near ? missing : missing + 2 * Math.abs(lateral);
    const [ours, theirs] = [room(a, side, whole), room(b, -side, whole)];
    const first = Math.min(ours, whole * mine);
    const other = Math.min(theirs, whole - first);
    const all = Math.min(ours, whole - other);
    return { side, a: all, b: other, short: whole - all - other };
  });
  const [here, there] = sides;
  if (here === undefined || there === undefined) return;
  const way = there.short < here.short - CHANGE_SIDES_M ? there : here;
  a.want = { x: a.want.x + nx * way.side * way.a, z: a.want.z + nz * way.side * way.a };
  b.want = { x: b.want.x - nx * way.side * way.b, z: b.want.z - nz * way.side * way.b };
}

/** One moment: who steps aside, and how far each has got with it. */
export function makeWay(
  state: WayState,
  bodies: readonly StagedBody[],
  dt: number,
  free: Free,
): WayState {
  if (dt <= 0) return state;
  const back = Math.exp(-dt / STAGE_ROOM.returnSeconds);
  const ways = bodies.map((body) => {
    const was = wayOf(state, body);
    const vx = was === undefined ? 0 : (body.x - was.body.x) / dt;
    const vz = was === undefined ? 0 : (body.z - was.body.z) / dt;
    const { x, z } = was?.aside ?? NONE;
    return { body, was, vx, vz, want: { x: x * back, z: z * back } };
  });
  ways.forEach((a, i) => {
    for (const b of ways.slice(i + 1)) passBy(a, b, free);
  });
  const walkers = ways.map((way) => walkerOf(way, free));
  settle(walkers, free);
  walkers.forEach((walker, i) => {
    const way = ways[i];
    if (way) way.want = { x: walker.x - walker.body.x, z: walker.z - walker.body.z };
  });
  const next = new Map<string, Way>();
  for (const { body, was, want } of ways) {
    if (body.held) {
      /* Sitting down, what is left of his step aside goes as he settles, not all at once. */
      const { x, z } = state.get(body.id)?.aside ?? NONE;
      next.set(body.id, { body, aside: { x: x * back, z: z * back } });
      continue;
    }
    const { x, z } = was?.aside ?? want;
    const far = Math.hypot(want.x - x, want.z - z);
    const move = Math.min(
      far * (1 - Math.exp(-STAGE_ROOM.stepRate * dt)),
      STAGE_ROOM.stepSpeed * dt,
    );
    const share = far < 1e-6 ? 0 : move / far;
    const eased = { x: x + (want.x - x) * share, z: z + (want.z - z) * share };
    next.set(body.id, { body, aside: withinWalls(body, eased, free) });
  }
  return next;
}
