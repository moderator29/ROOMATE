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
 * Which roommates are standing far enough away to be approached later.
 *
 * All four of the flat's spawn points sit within a metre of each other in
 * the entrance hall — they are the one place the apartment data guarantees
 * is clear — so at the first tick every roommate is already inside greeting
 * distance and the opening quest completed itself before the player had
 * moved. You meet someone by going to them, which means you have to have
 * been apart from them first. A caller remembers who has been apart and only
 * greets those.
 */
export function farFrom(
  agents: readonly GreetableAgent[],
  player: GreetPoint,
  radiusMetres: number = INTERACT.greetMetres,
): readonly CharacterId[] {
  const reach = radiusMetres * radiusMetres;
  const out: CharacterId[] = [];
  for (const agent of agents) {
    const dx = agent.mover.x - player.x;
    const dz = agent.mover.z - player.z;
    if (dx * dx + dz * dz > reach) out.push(agent.id);
  }
  return out;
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
