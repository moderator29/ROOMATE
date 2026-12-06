/**
 * Saying hello.
 *
 * The flat's opening quest asks the player to meet all three roommates, and
 * the counter behind it was written, read by the quest, and never once
 * incremented — so the first thing a new player is told to do could not be
 * done. This is the rule that moves it: walk up to a roommate and you have
 * met him.
 *
 * Pure and deterministic, like everything else in this package: it is handed
 * the cast, where the player is standing and who has already been met, and it
 * answers with whoever is newly within greeting distance.
 */

import { INTERACT, type CharacterId } from '@roomate/content';

/** Just enough of an agent to stand somewhere. */
export interface GreetableAgent {
  readonly id: CharacterId;
  readonly mover: { readonly x: number; readonly z: number };
}

export interface GreetPoint {
  readonly x: number;
  readonly z: number;
}

/**
 * Which roommates the player has just met, nearest first.
 *
 * `met` is everyone greeted so far; anyone in it is skipped, so a roommate
 * counts once however many times you walk past him. Nearest first so a
 * caller that only wants one greeting at a time takes the obvious one.
 */
export function greetNearby(
  agents: readonly GreetableAgent[],
  player: GreetPoint,
  met: ReadonlySet<CharacterId>,
  radiusMetres: number = INTERACT.greetMetres,
): readonly CharacterId[] {
  const reach = radiusMetres * radiusMetres;
  const found: { id: CharacterId; distance: number }[] = [];
  for (const agent of agents) {
    if (met.has(agent.id)) continue;
    const dx = agent.mover.x - player.x;
    const dz = agent.mover.z - player.z;
    const distance = dx * dx + dz * dz;
    if (distance > reach) continue;
    found.push({ id: agent.id, distance });
  }
  return found.sort((a, b) => a.distance - b.distance).map((entry) => entry.id);
}
