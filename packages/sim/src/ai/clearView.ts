/**
 * Nobody stands between the player and the lens when a room is first shown.
 *
 * The flat goes on living behind its loading door, so whoever was walking by
 * could be a step in front of the camera as it opened, drawn half away: the
 * first thing a newcomer saw was a see-through raccoon with himself behind
 * it (22 December). `clearTheView` is asked while the room cannot be seen
 * yet, and as a staged scene hands it back: whoever is on that line, on his
 * feet or in a seat, starts somewhere else. `keepTheView` is asked every
 * step until a newcomer has walked: nobody steps on to the line
 * and nobody sits down on it. He waits where he was, and goes on afterwards.
 */

import { CAMERA, CAMERA_INDOOR, FIRST_LOOK } from '@roomate/content';
import type { AgentsState } from './agents.js';
import { releaseAll } from './reservations.js';
import type { Agent } from './types.js';

interface Spot {
  readonly x: number;
  readonly z: number;
}

/** Where he is drawn: on the seat he has taken, or null where he stands. */
export type SeatedAt = (agent: Agent) => Spot | null;

/** Where the lens will stand for the first look, before there is one: the upright phone's, off to his side. */
export function firstLens(player: Spot): Spot {
  const yaw = (CAMERA.yaw * Math.PI) / 180;
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  const { reachMetres: reach } = FIRST_LOOK;
  const { sideShift } = CAMERA_INDOOR.upright;
  return {
    x: player.x + sin * reach + cos * sideShift,
    z: player.z + cos * reach - sin * sideShift,
  };
}

/** Whether somebody standing at `at` is in the strip between the player and a lens. */
export function inTheWayOfTheLens(player: Spot, at: Spot, lens: Spot): boolean {
  const length = apart(lens, player);
  if (length === 0) return false;
  const [x, z] = [(lens.x - player.x) / length, (lens.z - player.z) / length];
  const [dx, dz] = [at.x - player.x, at.z - player.z];
  const towards = dx * x + dz * z;
  return towards > 0 && towards < length && Math.abs(dx * z - dz * x) < FIRST_LOOK.sideMetres;
}

const apart = (a: Spot, b: Spot): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Him, on his feet somewhere else, with whatever he was on his way to let go. */
function standing(agent: Agent, at: Spot): Agent {
  return {
    ...agent,
    mover: { ...agent.mover, x: at.x, z: at.z, speed: 0 },
    goal: null,
    targetObjectId: null,
    verb: null,
    seatOn: null,
    seat: 0,
    activity: 'idle',
    path: [],
    remainingMinutes: 0,
    walkedMinutes: 0,
    stalledMinutes: 0,
    passageMinutes: 0,
    givingWay: null,
    wasAt: null,
  };
}

/**
 * The household with nobody in front of the lens. Each who was goes to the
 * nearest of `spots` that is out of its way and that nobody has.
 */
export function clearTheView(
  state: AgentsState,
  player: Spot,
  lens: Spot,
  spots: readonly Spot[],
  seatedAt: SeatedAt,
): AgentsState {
  let { agents, reservations } = state;
  for (const agent of state.agents) {
    const { id, mover } = agent;
    if (!inTheWayOfTheLens(player, seatedAt(agent) ?? mover, lens)) continue;
    const others = [player, ...agents.flatMap((one) => (one.id === id ? [] : [one.mover]))];
    const [to] = spots
      .filter((spot) => !inTheWayOfTheLens(player, spot, lens))
      .filter((spot) => others.every((one) => apart(one, spot) >= FIRST_LOOK.apartMetres))
      .sort((a, b) => apart(a, mover) - apart(b, mover));
    if (to === undefined) continue;
    agents = agents.map((one) => (one.id === id ? standing(one, to) : one));
    reservations = releaseAll(reservations, id);
  }
  return agents === state.agents ? state : { ...state, agents, reservations };
}

/** One step of the household, less whatever would put somebody on the line. */
export function keepTheView(
  before: AgentsState,
  after: AgentsState,
  player: Spot,
  lens: Spot,
  seatedAt: SeatedAt,
): AgentsState {
  const hides = (one: Agent): boolean =>
    inTheWayOfTheLens(player, seatedAt(one) ?? one.mover, lens);
  const agents = after.agents.map((agent) => {
    const was = before.agents.find(({ id }) => id === agent.id);
    if (was === undefined || !hides(agent) || hides(was)) return agent;
    return { ...was, mover: { ...was.mover, speed: 0 } };
  });
  return { ...after, agents };
}
