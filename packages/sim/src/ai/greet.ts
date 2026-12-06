/**
 * Saying hello.
 *
 * The flat's opening quest asks the player to meet the roommates, and the
 * counter behind it was written, read by the quest, and never once
 * incremented — so the first thing a new player is told to do could not be
 * done. This is the rule that moves it.
 *
 * Greeting is a verb the player chooses, not something proximity infers. An
 * earlier version counted a roommate met whenever he came inside two metres,
 * which cost two bugs: the flat's spawn points all sit within a metre of each
 * other, so the quest finished before the player had moved; and the gate that
 * fixed that — you must have been apart from somebody before you can meet him
 * — made the quest depend on an approach, separate, approach again sequence
 * that a player exploring the flat does not reliably perform. Measured on a
 * real drive, the player reached 7cm from a roommate and still never
 * qualified. So the rule here only answers "who could you say hello to from
 * where you are standing"; the player presses the button, and the greeting is
 * unmistakably his.
 *
 * Pure and deterministic, like everything else in this package.
 */

import { INTERACT, type CharacterId } from '@roomate/content';

/** Just enough of an agent to stand somewhere and be busy doing it. */
export interface GreetableAgent {
  readonly id: CharacterId;
  readonly mover: { readonly x: number; readonly z: number };
  /** What he is up to. A sleeping raccoon is not introducing himself. */
  readonly goal?: string | null;
}

export interface GreetPoint {
  readonly x: number;
  readonly z: number;
}

/**
 * Who the player could say hello to from here, nearest first.
 *
 * `met` is everyone greeted already; anyone in it is skipped, so a roommate
 * is offered once and then stops cluttering the action button. A sleeping
 * one is skipped too. Nearest first, because the HUD puts the first one on
 * the button.
 */
export function greetablesInRange(
  agents: readonly GreetableAgent[],
  player: GreetPoint,
  met: ReadonlySet<CharacterId>,
  radiusMetres: number = INTERACT.greetMetres,
): readonly CharacterId[] {
  const reach = radiusMetres * radiusMetres;
  const found: { id: CharacterId; distance: number }[] = [];
  for (const agent of agents) {
    if (met.has(agent.id)) continue;
    // Standing over a sleeping roommate and having him answer brightly is
    // the sort of thing that tells a player nobody is really in there.
    if (agent.goal === 'sleep') continue;
    const dx = agent.mover.x - player.x;
    const dz = agent.mover.z - player.z;
    const distance = dx * dx + dz * dz;
    if (distance > reach) continue;
    found.push({ id: agent.id, distance });
  }
  return found.sort((a, b) => a.distance - b.distance).map((entry) => entry.id);
}
