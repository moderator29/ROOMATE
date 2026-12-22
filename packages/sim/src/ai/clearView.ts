/**
 * Nobody stands between the player and the lens when a room is first shown.
 *
 * The flat goes on living behind its loading door, so whoever was walking by
 * could be a step in front of the camera as it opened, drawn half away: the
 * first thing a newcomer saw was a see-through raccoon with himself behind
 * it (22 December). `clearTheView` is asked once, while the room cannot be
 * seen yet or as a staged scene hands it back: whoever is on that line, on
 * his feet or in a seat, starts somewhere else. `keepTheView` is asked every
 * step after that until a newcomer has walked: nobody steps on to the line
 * and nobody sits down on it. He waits where he was, and goes on afterwards.
 */

import { CAMERA, FIRST_LOOK } from '@roomate/content';
import type { AgentsState } from './agents.js';
import { releaseAll } from './reservations.js';
import type { Agent } from './types.js';

interface Spot {
  readonly x: number;
  readonly z: number;
}

/** Where he is drawn: on the seat he has taken, or null where he stands. */
export type SeatedAt = (agent: Agent) => Spot | null;

const DEG = Math.PI / 180;

/** Whether somebody standing at `at` hides the player from the flat's lens. */
export function inTheWayOfTheLens(player: Spot, at: Spot, yaw: number = CAMERA.yaw): boolean {
  const [x, z] = [at.x - player.x, at.z - player.z];
  const [sin, cos] = [Math.sin(yaw * DEG), Math.cos(yaw * DEG)];
  const towards = x * sin + z * cos;
  const aside = Math.abs(x * cos - z * sin);
  return towards > 0 && towards < FIRST_LOOK.reachMetres && aside < FIRST_LOOK.sideMetres;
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
  spots: readonly Spot[],
  seatedAt: SeatedAt,
): AgentsState {
  let { agents, reservations } = state;
  for (const agent of state.agents) {
    const { id, mover } = agent;
    if (!inTheWayOfTheLens(player, seatedAt(agent) ?? mover)) continue;
    const others = [player, ...agents.flatMap((one) => (one.id === id ? [] : [one.mover]))];
    const [to] = spots
      .filter((spot) => !inTheWayOfTheLens(player, spot))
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
  seatedAt: SeatedAt,
): AgentsState {
  const hides = (one: Agent): boolean => inTheWayOfTheLens(player, seatedAt(one) ?? one.mover);
  const agents = after.agents.map((agent) => {
    const was = before.agents.find(({ id }) => id === agent.id);
    if (was === undefined || !hides(agent) || hides(was)) return agent;
    return { ...was, mover: { ...was.mover, speed: 0 } };
  });
  return { ...after, agents };
}
