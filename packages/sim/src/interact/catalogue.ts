/**
 * The interaction catalogue, indexed for lookup.
 *
 * The data lives in `packages/content`; this only arranges it so the resolver
 * and the HUD can ask "what can I do with a fridge" without walking the list
 * every frame.
 */

import {
  INTERACTIONS,
  type InteractionDef,
  type InteractionTargetKind,
  type InteractionVerb,
} from '@roomate/content';

const BY_KIND = new Map<InteractionTargetKind, InteractionDef[]>();
for (const def of INTERACTIONS) {
  for (const kind of def.kinds) {
    const list = BY_KIND.get(kind);
    if (list) list.push(def);
    else BY_KIND.set(kind, [def]);
  }
}

const EMPTY: readonly InteractionDef[] = [];

/** Everything you can do with this kind of object, in catalogue order. */
export function interactionsForKind(kind: InteractionTargetKind): readonly InteractionDef[] {
  return BY_KIND.get(kind) ?? EMPTY;
}

/** The one interaction a kind and a verb name, if there is one. */
export function findInteraction(
  kind: InteractionTargetKind,
  verb: InteractionVerb,
): InteractionDef | undefined {
  return interactionsForKind(kind).find((def) => def.verb === verb);
}

/** The verb a prompt shows when the player has not opened the sheet. */
export function primaryInteraction(kind: InteractionTargetKind): InteractionDef | undefined {
  return interactionsForKind(kind)[0];
}
