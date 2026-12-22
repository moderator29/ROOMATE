/**
 * The one thing in reach most worth doing now, and why.
 *
 * It reads what the flat already punishes, in the same order: his own lowest
 * need, then the state of the place. With nothing wrong there is no best
 * thing, and the list says so by not picking one.
 */

import { ECONOMY, NEEDS, NEED_KEYS, type InteractionDef, type NeedKey } from '@roomate/content';
import type { Interactable, Needs } from '@roomate/sim';

/** From here down a need is worth a thought, well before he complains of it. */
const COULD_DO_WITH = 50;

export type Why =
  { readonly kind: 'empty' | 'low' | 'soon'; readonly need: NeedKey } | { readonly kind: 'mess' };

export interface BestNow {
  readonly item: Interactable;
  readonly def: InteractionDef;
  readonly why: Why;
}

/** The verb that does most of `worth`, the nearer of two that do the same. */
function most(
  around: readonly Interactable[],
  worth: (def: InteractionDef) => number,
): { readonly item: Interactable; readonly def: InteractionDef } | null {
  let best: { readonly item: Interactable; readonly def: InteractionDef } | null = null;
  let top = 0;
  for (const item of around)
    for (const def of item.interactions) {
      const gain = worth(def);
      if (gain <= top) continue;
      top = gain;
      best = { item, def };
    }
  return best;
}

function urgency(value: number): 'empty' | 'low' | 'soon' | null {
  if (value < NEEDS.criticalBelow) return 'empty';
  if (value < NEEDS.complainBelow) return 'low';
  return value < COULD_DO_WITH ? 'soon' : null;
}

/** A gate he would fail is not advice. */
function allowed(def: InteractionDef, needs: Needs): boolean {
  return (def.requires ?? []).every(
    ({ need, min, max }) =>
      (min === undefined || needs[need] >= min) && (max === undefined || needs[need] <= max),
  );
}

export function bestNow(
  /** Nearest first. */
  around: readonly Interactable[],
  needs: Needs,
  cleanliness: number,
): BestNow | null {
  const lowest = [...NEED_KEYS].sort((a, b) => needs[a] - needs[b]);
  for (const need of lowest) {
    const kind = urgency(needs[need]);
    if (kind === null) break;
    /* A dirty flat comes before a need that can wait. */
    if (kind === 'soon' && cleanliness < ECONOMY.messyBelow) break;
    const found = most(around, (def) => (allowed(def, needs) ? (def.needDeltas[need] ?? 0) : 0));
    if (found !== null) return { ...found, why: { kind, need } };
  }
  if (cleanliness >= ECONOMY.messyBelow) return null;
  const chore = most(around, (def) => (allowed(def, needs) ? def.cleanlinessDelta : 0));
  return chore === null ? null : { ...chore, why: { kind: 'mess' } };
}
