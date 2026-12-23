/**
 * Nobody idle stands in front of somebody who is only standing there.
 *
 * Every body is drawn whole now, so a flatmate on the line between the lens
 * and the player hides him for as long as the two of them stand still, and a
 * flatmate with nothing to do stood there half a sim hour (23 December). Once
 * the player has stood a moment, whoever idles in front of him walks a step
 * or two to free floor off the line, at his own walk, and then lets be for a
 * while. Anybody seen doing something, or in a seat, is left to it, and the
 * caller names whoever is talking.
 *
 * Idle is how he looks. A job done sitting, at a thing with no seat of its
 * own (the table, spread with papers), has him on the open floor beside it for
 * an hour with no chair under him, and that was most of it.
 *
 * Looked at once a second and only while the player stands. Pure: the state
 * is handed in and handed back.
 */

import { MOVEMENT, STEP_ASIDE } from '@roomate/content';
import type { InteriorDef } from '@roomate/content';
import { stepMovement, type MoverState } from '../core/movement.js';
import { findInteraction } from '../interact/catalogue.js';
import { restFrameFor, restPoseFor } from '../interact/rest.js';
import type { Obstacles } from '../world/collision.js';
import type { AgentsState } from './agents.js';
import type { Agent } from './types.js';

interface Spot {
  readonly x: number;
  readonly z: number;
}

/** The lens, with its height above the floor. */
export interface Lens extends Spot {
  readonly y: number;
}

interface Going extends Spot {
  readonly seconds: number;
}

export interface LeavingState {
  /** Where the player stood last step, and for how long. */
  readonly player: Spot | null;
  readonly stillFor: number;
  readonly checkIn: number;
  /** Who is on his way out of the line, and where to. */
  readonly going: Readonly<Record<string, Going>>;
  /** Seconds before each of them may be asked again. */
  readonly rests: Readonly<Record<string, number>>;
}

export const NOBODY_LEAVING: LeavingState = {
  player: null,
  stillFor: 0,
  checkIn: 0,
  going: {},
  rests: {},
};

export interface LineInput {
  readonly player: Spot;
  readonly lens: Lens;
  readonly obstacles: Obstacles;
  readonly apartment: InteriorDef;
  readonly dtSeconds: number;
  /** Nobody is asked: a scene has the room. */
  readonly held: boolean;
  /** He is talking, or being talked to. */
  readonly talking: (id: string) => boolean;
}

/** Longest single step of a walk, in seconds, so no step outruns a wall. */
const WALK_STEP = 0.1;

const apart = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Whether somebody standing at `at` hides the player from the lens; `spare` asks for more room than that. */
export function hidesFromLens(player: Spot, at: Spot, lens: Lens, spare = 0): boolean {
  const length = apart(lens, player);
  if (length === 0) return false;
  const [x, z] = [(lens.x - player.x) / length, (lens.z - player.z) / length];
  const [dx, dz] = [at.x - player.x, at.z - player.z];
  const share = (dx * x + dz * z) / length;
  if (share <= 0 || share >= 1) return false;
  const { bodyHalfMetres: half, bodyTallMetres, seenAtMetres } = STEP_ASIDE;
  /* The line climbs to the lens, and near it runs over his head. */
  if (seenAtMetres + share * (lens.y - seenAtMetres) > bodyTallMetres) return false;
  /* Nearer the lens the player's own half looks narrower beside his. */
  return Math.abs(dx * z - dz * x) < half + half * (1 - share) + spare;
}

/** Whether he is only there, to look at: nothing in his paws and no seat under him. */
export function looksIdle(agent: Agent, apartment: InteriorDef): boolean {
  const { activity, targetObjectId, verb, seat } = agent;
  if (activity !== 'using') return activity === 'idle';
  const object = apartment.objects.find(({ id }) => id === targetObjectId);
  if (object === undefined || verb === null) return false;
  const anim = findInteraction(object.kind, verb)?.anim;
  if (anim === undefined || restPoseFor(anim) === undefined) return false;
  return restFrameFor(object, anim, seat) === undefined;
}

/** One stretch of his walk towards a spot. */
function walkTowards(mover: MoverState, to: Spot, seconds: number, floor: Obstacles): MoverState {
  let now = mover;
  for (let left = seconds; left > 1e-6; left -= WALK_STEP) {
    const away = apart(now, to);
    if (away < STEP_ASIDE.thereMetres) return { ...now, speed: 0 };
    const step = Math.min(WALK_STEP, left);
    /* Eased off over the last of it, or he walks past it. */
    const pace = Math.min(1, away / (MOVEMENT.walkSpeed * WALK_STEP * 2));
    const push = {
      x: ((to.x - now.x) / away) * pace,
      z: ((to.z - now.z) / away) * pace,
      run: false,
    };
    now = stepMovement(now, push, step, floor);
  }
  return now;
}

/** The nearest free floor off the line that he can walk straight to, or null. */
function roomFor(agent: Agent, others: readonly Spot[], input: LineInput): Spot | null {
  const { player, lens, obstacles } = input;
  const { mover } = agent;
  const { steps, ways, apartMetres, spareMetres, patienceSeconds, thereMetres } = STEP_ASIDE;
  const across = Math.atan2(lens.x - player.x, lens.z - player.z) + Math.PI / 2;
  for (const metres of steps) {
    for (let way = 0; way < ways; way += 1) {
      const turn = across + (way * 2 * Math.PI) / ways;
      const to = { x: mover.x + Math.sin(turn) * metres, z: mover.z + Math.cos(turn) * metres };
      if (hidesFromLens(player, to, lens, spareMetres)) continue;
      if (others.some((one) => apart(one, to) < apartMetres)) continue;
      const end = walkTowards(mover, to, patienceSeconds, obstacles);
      if (apart(end, to) < thereMetres) return to;
    }
  }
  return null;
}

/** Every entry of a record, changed or dropped. */
function mapped<T>(
  from: Readonly<Record<string, T>>,
  change: (one: T, id: string) => T | null,
): Record<string, T> {
  const out: Record<string, T> = {};
  for (const [id, one] of Object.entries(from)) {
    const now = change(one, id);
    if (now !== null) out[id] = now;
  }
  return out;
}

export function leaveTheLine(
  leaving: LeavingState,
  state: AgentsState,
  input: LineInput,
): { readonly leaving: LeavingState; readonly state: AgentsState } {
  const { player, dtSeconds, held, talking } = input;
  const still =
    leaving.player !== null &&
    apart(leaving.player, player) <= MOVEMENT.sneakSpeed * dtSeconds * 0.1;
  const stillFor = still ? leaving.stillFor + dtSeconds : 0;
  const rests = mapped(leaving.rests, (left) => (left > dtSeconds ? left - dtSeconds : null));
  const free = (agent: Agent): boolean =>
    !held && !talking(agent.id) && looksIdle(agent, input.apartment);

  /* On his way: the rest of the walk, unless something came up. */
  const byId = new Map(state.agents.map((agent) => [agent.id as string, agent]));
  const going = mapped(leaving.going, (to, id) => {
    const agent = byId.get(id);
    if (agent === undefined || !free(agent)) return null;
    const seconds = to.seconds + dtSeconds;
    const there = apart(agent.mover, to) < STEP_ASIDE.thereMetres;
    const stops = there || seconds > STEP_ASIDE.patienceSeconds;
    const mover = stops
      ? { ...agent.mover, speed: 0 }
      : walkTowards(agent.mover, to, dtSeconds, input.obstacles);
    byId.set(id, { ...agent, mover });
    return stops ? null : { ...to, seconds };
  });

  let checkIn = Math.max(0, leaving.checkIn - dtSeconds);
  if (!held && stillFor >= STEP_ASIDE.stillSeconds && checkIn === 0) {
    checkIn = STEP_ASIDE.checkSeconds;
    for (const agent of byId.values()) {
      const { id, mover } = agent;
      if (!free(agent) || id in going || id in rests) continue;
      if (!hidesFromLens(player, mover, input.lens)) continue;
      const others = [
        player,
        ...[...byId.values()].flatMap((one) => (one.id === id ? [] : [going[one.id] ?? one.mover])),
      ];
      const to = roomFor(agent, others, input);
      rests[id] = STEP_ASIDE.restSeconds + (to === null ? 0 : STEP_ASIDE.patienceSeconds);
      if (to !== null) going[id] = { ...to, seconds: 0 };
    }
  }

  const agents = state.agents.map((agent) => byId.get(agent.id) ?? agent);
  const changed = agents.some((agent, i) => agent !== state.agents[i]);
  return {
    leaving: { player: { x: player.x, z: player.z }, stillFor, checkIn, going, rests },
    state: changed ? { ...state, agents } : state,
  };
}
