/**
 * Which raccoon each person on the street is drawn as.
 *
 * Decided by what they do — the role the simulation gave them, or the
 * counter a keeper stands behind — and then by their own id, so the same
 * person is the same raccoon every time they walk past. The tables are
 * `CROWD_CASTING_*` in `packages/content`; a new model is a new id there.
 */

import {
  CROWD_CASTING_ANYONE,
  CROWD_CASTING_BY_ROLE,
  CROWD_CASTING_KEEPERS,
  CROWD_MODEL_IDS,
  getCharacter,
  type CrowdCasting,
  type CrowdModelId,
} from '@roomate/content';

const KEEPER_PREFIX = 'keeper-';

/** A stable number in [0, 1) from a string. Not the sim's dice: drawing only. */
export function hashUnit(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967296;
}

function pick(list: readonly CrowdCasting[], roll: number): CrowdModelId {
  const total = list.reduce((sum, entry) => sum + entry.weight, 0);
  let left = roll * total;
  for (const entry of list) {
    left -= entry.weight;
    if (left < 0) return entry.model;
  }
  return list[list.length - 1]?.model ?? 'shopkeeper';
}

export function castFor(personId: string, roleId: string | undefined): CrowdModelId {
  if (personId.startsWith(KEEPER_PREFIX)) {
    const keeper = CROWD_CASTING_KEEPERS[personId.slice(KEEPER_PREFIX.length)];
    if (keeper !== undefined) return keeper;
  }
  const list = (roleId === undefined ? undefined : CROWD_CASTING_BY_ROLE[roleId]) ?? CROWD_CASTING_ANYONE;
  return pick(list, hashUnit(personId));
}

/**
 * The same choice, but never a model somebody standing close by already is.
 *
 * Cast once, when a person first appears, against whoever is already drawn
 * near them, and kept from then on — a person never changes raccoon in
 * front of you. The role's own models are tried first, in an order of the
 * person's own, then the whole roster; only if every model is taken nearby
 * does the first choice stand.
 */
export function castAvoiding(
  personId: string,
  roleId: string | undefined,
  avoid: ReadonlySet<CrowdModelId>,
): CrowdModelId {
  const first = castFor(personId, roleId);
  /* A keeper is a named regular behind their own counter: always the same raccoon. */
  if (personId.startsWith(KEEPER_PREFIX) || !avoid.has(first)) return first;
  const start = Math.floor(hashUnit(`${personId}#again`) * CROWD_MODEL_IDS.length);
  const role = roleId === undefined ? undefined : CROWD_CASTING_BY_ROLE[roleId];
  const roleModels = (role ?? []).map((entry) => entry.model);
  const order = [
    ...roleModels,
    ...CROWD_MODEL_IDS.map((_, i) => CROWD_MODEL_IDS[(start + i) % CROWD_MODEL_IDS.length]),
  ];
  for (const model of order) if (model !== undefined && !avoid.has(model)) return model;
  return first;
}

/** The model's place in the far flipbook, which is laid out in content's order. */
export function modelIndex(model: CrowdModelId): number {
  return Math.max(0, CROWD_MODEL_IDS.indexOf(model));
}

/** The full model, from the cast's own record, so a new character drops in. */
export function nearUrl(model: CrowdModelId): string {
  return getCharacter(model)?.model ?? `/assets/raccoon/${model}.glb`;
}

export function farUrl(model: CrowdModelId): string {
  return `/assets/raccoon/crowd/${model}.glb`;
}
