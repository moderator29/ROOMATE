/**
 * Casting a bit from whoever is really in the flat (`COMEDY.md` §3.3, §3.5).
 *
 * Roles are filled by personality fit, never hard-wired, and a real player
 * who fits is cast before any roommate: if you and your friend share a flat
 * and he eats your pizza, he is the culprit and you are the owner. The
 * chooser's role goes to a player whenever one fits it.
 */

import { COMEDY_TUNING, type BitDef, type BitRole, type RoleDef } from '@roomate/content';
import { pickWeighted, type RngState } from '../core/rng.js';
import type { ComedyActor, ComedyScene } from './scene.js';

export interface Casting {
  readonly cast: Readonly<Partial<Record<BitRole, string>>>;
  readonly bystanders: readonly string[];
}

function fitOf(role: RoleDef, actor: ComedyActor): number {
  return role.fit?.[actor.character] ?? COMEDY_TUNING.defaultFit;
}

function inState(role: RoleDef, actor: ComedyActor): boolean {
  if (role.state === 'awake') return actor.awake;
  if (role.state === 'asleep') return !actor.awake;
  return true;
}

/** Whether an actor could play this role in this bit right now. */
function canPlay(def: BitDef, role: RoleDef, actor: ComedyActor): boolean {
  if (actor.busy === true) return false;
  if (!actor.home || !inState(role, actor) || fitOf(role, actor) <= 0) return false;
  const low = def.when.culpritLow;
  if (role.role === 'culprit' && low !== undefined && actor.needs[low.need] >= low.below) {
    return false;
  }
  return true;
}

/**
 * Casts every role, or answers null when a role the bit needs cannot be
 * filled. Roles are filled in the order the bit lists them.
 */
export function castBit(
  def: BitDef,
  scene: ComedyScene,
  rng: RngState,
): { readonly casting: Casting | null; readonly rng: RngState } {
  const taken = new Set<string>();
  const cast: Partial<Record<BitRole, string>> = {};
  let state = rng;
  for (const role of def.roles) {
    const candidates = scene.actors.filter(
      (actor) => !taken.has(actor.id) && canPlay(def, role, actor),
    );
    const players = candidates.filter((actor) => actor.isPlayer);
    const pool = role.role === def.chooser && players.length > 0 ? players : candidates;
    const picked = pickWeighted(
      state,
      pool,
      (actor) => fitOf(role, actor) * (actor.isPlayer ? COMEDY_TUNING.playerFit : 1),
    );
    state = picked.state;
    if (picked.value === undefined) {
      if (role.optional === true) continue;
      return { casting: null, rng: state };
    }
    taken.add(picked.value.id);
    cast[role.role] = picked.value.id;
  }
  const bystanders = scene.actors
    .filter((actor) => actor.home && actor.awake && actor.busy !== true && !taken.has(actor.id))
    .map((actor) => actor.id);
  return { casting: { cast, bystanders }, rng: state };
}
