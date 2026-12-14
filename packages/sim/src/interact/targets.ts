/**
 * Everything the player is standing near, as one list.
 *
 * `docs/INTERACTION-CONTRACT.md` §6 step 3: the flat's objects and its
 * roommates, expressed as `InteractionTarget`s from the data that already
 * fills `nearby`, `within` and `greetable`. No new machinery and no second
 * idea of what a verb is — the catalogue still says which verbs a kind
 * offers, the resolver's own gates still say whether one may be taken, and
 * this puts both into the shape the panel reads.
 *
 * The seam, in one line: **availability is decided here and arrives as a
 * written sentence.** A panel that has to work out whether a raccoon is too
 * tired to cook is a panel that can get it wrong.
 *
 * Pure: no clock of its own, no randomness. The same state gives the same
 * list on every device, which is what lets the server fill it too.
 */

import { INTERACT, REFUSAL, objectLabel, type InteractionDef } from '@roomate/content';
import type {
  ActionRank,
  ActionState,
  InteractionAction,
  InteractionTarget,
} from '@roomate/shared';
import { gateRefusal, type HouseholdState, type Interactable } from './interact.js';
import type { Needs } from '../needs/needs.js';

/** A roommate the player could say hello to, as the flat already knows them. */
export interface GreetableTarget {
  readonly id: string;
  /** What the panel calls them: "Nel", "The Boss". */
  readonly name: string;
  readonly distance: number;
}

/** The action the player is in the middle of, so the panel can draw the ring. */
export interface RunningTarget {
  readonly targetId: string;
  readonly actionId: string;
  /** 0 to 1. */
  readonly progress: number;
}

export interface TargetsInput {
  /** In arm's reach, nearest first. */
  readonly nearby: readonly Interactable[];
  /** A few steps off, nearest first. Offered under the ones in reach. */
  readonly within: readonly Interactable[];
  /** Roommates close enough to say hello to who have not been met. */
  readonly greetable: readonly GreetableTarget[];
  /** The player's own needs, for the gates a verb carries. */
  readonly needs: Needs;
  /** True while a timed interaction is running: everything else must wait. */
  readonly busy: boolean;
  readonly household: HouseholdState;
  readonly running: RunningTarget | null;
}

/** The id an action carries on the wire: the interaction's own id. */
function actionIdOf(def: InteractionDef): string {
  return def.id;
}

/**
 * Where an action ranks on its own target.
 *
 * Catalogue order is already "what you most likely meant" — it is the order
 * the action button has shown since the flat was built — so the first verb
 * is the primary one, the second is secondary, and the rest go behind More.
 */
function rankOf(index: number): ActionRank {
  if (index === 0) return 'primary';
  return index === 1 ? 'secondary' : 'extra';
}

/**
 * Whether this verb can be taken right now, and the sentence if it cannot.
 *
 * Distance is deliberately not a refusal. A target a few steps away is still
 * offered, and tapping it walks the raccoon over and does the thing when
 * they arrive — one tap, not a tap and a refusal.
 */
function stateOf(def: InteractionDef, input: TargetsInput, targetId: string): ActionState {
  const running = input.running;
  if (running !== null && running.targetId === targetId && running.actionId === def.id) {
    return { kind: 'running', progress: Math.min(1, Math.max(0, running.progress)) };
  }
  if (input.busy) return { kind: 'cannot', line: REFUSAL.busy };
  const gate = gateRefusal(def, input.needs);
  if (gate !== undefined) return { kind: 'cannot', line: gate };
  if (def.moneyDelta < 0 && input.household.balance + def.moneyDelta < 0) {
    return { kind: 'cannot', line: REFUSAL.broke };
  }
  return { kind: 'ready' };
}

/**
 * The verbs come from the interactable rather than the catalogue: it has
 * already dropped any verb that contradicts what the raccoon is wearing and
 * worded the rest for him (`interactablesInRange`).
 */
function actionsFor(
  thing: Interactable,
  input: TargetsInput,
  targetId: string,
): readonly InteractionAction[] {
  return thing.interactions.map((def, index) => ({
    id: actionIdOf(def),
    label: def.tag,
    note: def.label,
    rank: rankOf(index),
    state: stateOf(def, input, targetId),
    seconds: def.durationMinutes === 0 ? null : def.durationMinutes * 60,
  }));
}

function objectTarget(
  thing: Interactable,
  input: TargetsInput,
  reach: 'now' | 'walk',
): InteractionTarget | null {
  const actions = actionsFor(thing, input, thing.objectId);
  /* A thing with nothing to do to it is not a target. A heading with no
     verbs under it is the empty panel the contract rules out. */
  if (actions.length === 0) return null;
  return {
    id: thing.objectId,
    kind: 'object',
    name: objectLabel(thing.kind) ?? thing.kind,
    line: null,
    distance: thing.distance,
    reach,
    incidental: thing.incidental,
    actions,
  };
}

/** Saying hello: the one verb a roommate offers before you have met them. */
const GREET_ACTION_ID = 'greet';

function greetTarget(who: GreetableTarget): InteractionTarget {
  return {
    id: who.id,
    kind: 'character',
    name: who.name,
    line: null,
    distance: who.distance,
    reach: who.distance <= INTERACT.reachMetres ? 'now' : 'walk',
    incidental: false,
    actions: [
      {
        id: GREET_ACTION_ID,
        label: 'Say hello',
        note: 'You have not met yet.',
        rank: 'primary',
        state: { kind: 'ready' },
        seconds: null,
      },
    ],
  };
}

/**
 * Everything near the player, nearest first, with the things in reach ahead
 * of the things a few steps off.
 *
 * Incidental targets — the rug underfoot, the picture on the wall — keep
 * their place in the list and carry the flag; the panel is the half that
 * decides they are never offered first.
 *
 * Two things that read the same are one row: see `oneOfEachName`.
 */
export function interactionTargets(input: TargetsInput): readonly InteractionTarget[] {
  const out: InteractionTarget[] = [];
  for (const who of input.greetable) out.push(greetTarget(who));
  for (const thing of input.nearby) {
    const target = objectTarget(thing, input, 'now');
    if (target !== null) out.push(target);
  }
  for (const thing of input.within) {
    /* A thing cannot be in both lists, but a caller that passes the same
       one twice would otherwise draw it twice. */
    if (out.some((already) => already.id === thing.objectId)) continue;
    const target = objectTarget(thing, input, 'walk');
    if (target !== null) out.push(target);
  }
  out.sort((a, b) => {
    if (a.reach !== b.reach) return a.reach === 'now' ? -1 : 1;
    /* The same rule `interactablesInRange` already sorts by: the rug under
       the raccoon's feet is nearer than the fridge it is standing at, and
       the whole room used to point at the carpet. */
    if (a.incidental !== b.incidental) return a.incidental ? 1 : -1;
    return a.distance - b.distance;
  });
  return oneOfEachName(out);
}

/**
 * One row per name. The flat has two plants, two pairs of slippers and four
 * dining chairs within a few steps of each other, and each pair arrived as
 * two targets with the same name and the same verbs under it: "Water Plant
 * — the plant", twice, with nothing on screen to say which plant either one
 * was. A player cannot choose between two rows that read the same, and a
 * panel that offers the choice is lying about having one.
 *
 * So the nearest keeps the name and the rest are dropped. The list is
 * already sorted — in reach before a few steps off, wanted before
 * incidental, nearest first — so the one kept is the one a tap meant, and
 * tapping it walks the raccoon to that plant and waters that plant. Nothing
 * is lost: the dropped ones carried the same verbs, in the same state, with
 * the same gates, because all of that comes from the kind.
 */
function oneOfEachName(targets: readonly InteractionTarget[]): readonly InteractionTarget[] {
  const kept = new Map<string, InteractionTarget>();
  for (const target of targets) {
    const name = `${target.kind}:${target.name}`;
    const already = kept.get(name);
    /*
     * The nearest wins, except against the one he is actually doing
     * something to. Sit on the far chair and the near one is nearer; drop
     * the far one and the ring and its Stop go off the panel while the
     * raccoon is still sitting there.
     */
    if (already === undefined || (isRunning(target) && !isRunning(already))) {
      kept.set(name, target);
    }
  }
  return [...kept.values()];
}

/** Whether this target is the one the player has an action running on. */
function isRunning(target: InteractionTarget): boolean {
  return target.actions.some((action) => action.state.kind === 'running');
}
