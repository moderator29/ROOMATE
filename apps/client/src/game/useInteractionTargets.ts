/**
 * Everything the player is standing near, for the contextual panel.
 *
 * The call on lane W's side of `docs/INTERACTION-CONTRACT.md` §4. It reads
 * what the flat already publishes — `nearby`, `within`, `greetable`, the
 * running action, the needs and the household — and hands back the one
 * shape the panel is agreed to read. Nothing is decided here: the rules are
 * `interactionTargets` in `packages/sim`, which is pure and runs the same
 * on the server when the room starts filling this.
 *
 * The panel never works out whether a verb may be taken. If it has to ask,
 * the contract has failed.
 */

import { useMemo } from 'react';
import { INTERACT, getCharacter, type CharacterId } from '@roomate/content';
import { interactionTargets, type GreetableTarget, type RunningTarget } from '@roomate/sim';
import type { InteractionTarget } from '@roomate/shared';
import { useGameStore } from './store.ts';
import { useSteadyHousehold, useSteadyNeeds } from './steady.ts';

/**
 * Roommates close enough to say hello to.
 *
 * `greetable` is already filtered to saying-hello distance by the sim, so
 * everyone in it is in reach by definition; the exact metres never left the
 * sim and the panel has no use for them. They carry the greet distance so
 * they sort behind whatever the raccoon is actually standing at.
 */
function greetablesOf(ids: readonly CharacterId[]): readonly GreetableTarget[] {
  return ids.map((id) => ({
    id,
    name: getCharacter(id).name,
    distance: INTERACT.greetMetres,
  }));
}

export function useInteractionTargets(): readonly InteractionTarget[] {
  const nearby = useGameStore((s) => s.nearby);
  const within = useGameStore((s) => s.within);
  const greetable = useGameStore((s) => s.greetable);
  const action = useGameStore((s) => s.action);
  const needs = useSteadyNeeds();
  const household = useSteadyHousehold();

  return useMemo(() => {
    const running: RunningTarget | null =
      action === null
        ? null
        : {
            targetId: action.objectId,
            actionId: action.interactionId,
            progress: action.progress,
          };
    return interactionTargets({
      nearby,
      within,
      greetable: greetablesOf(greetable),
      needs,
      busy: action !== null,
      household,
      running,
    });
  }, [nearby, within, greetable, action, needs, household]);
}
