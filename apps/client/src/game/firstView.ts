/**
 * A new player's first look at himself, kept clear.
 *
 * The room's lens stands off to his front, and a flatmate on the line
 * between them fills the picture with a see-through back. Until he has taken
 * his first steps nobody is put on that line and nobody walks over it: a
 * walker waits at its edge and goes on when the lesson is done.
 */

import { CAMERA, FIRST_VIEW } from '@roomate/content';
import type { AgentsState } from '@roomate/sim';

interface Spot {
  readonly x: number;
  readonly z: number;
}

const BEARING = (CAMERA.yaw * Math.PI) / 180;

/** Whether somebody standing here is between the player and the room's lens. */
export function inFirstView(player: Spot, at: Spot): boolean {
  const dx = at.x - player.x;
  const dz = at.z - player.z;
  const along = dx * Math.sin(BEARING) + dz * Math.cos(BEARING);
  const across = dx * Math.cos(BEARING) - dz * Math.sin(BEARING);
  return along > 0 && along < FIRST_VIEW.metres && Math.abs(across) < FIRST_VIEW.halfWidth;
}

/** Puts whoever stands in the view on the first free spot out of it. */
export function clearFirstView(
  state: AgentsState,
  player: Spot,
  spots: readonly Spot[],
): AgentsState {
  const taken: Spot[] = [player];
  for (const { mover } of state.agents) if (!inFirstView(player, mover)) taken.push(mover);
  const agents = state.agents.map((agent) => {
    if (!inFirstView(player, agent.mover)) return agent;
    const free = spots.find(
      (spot) =>
        !inFirstView(player, spot) &&
        taken.every((one) => Math.hypot(one.x - spot.x, one.z - spot.z) >= FIRST_VIEW.apart),
    );
    if (free === undefined) return agent;
    taken.push(free);
    return { ...agent, mover: { ...agent.mover, x: free.x, z: free.z, speed: 0 } };
  });
  return { ...state, agents };
}

/** One step of the flat with the view kept: a walker about to enter it waits where he was. */
export function keepFirstView(before: AgentsState, after: AgentsState, player: Spot): AgentsState {
  const agents = after.agents.map((agent) => {
    const was = before.agents.find((one) => one.id === agent.id)?.mover;
    if (was === undefined || !inFirstView(player, agent.mover) || inFirstView(player, was)) {
      return agent;
    }
    return { ...agent, mover: { ...was, speed: 0 } };
  });
  return { ...after, agents };
}
