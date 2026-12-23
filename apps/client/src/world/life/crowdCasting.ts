/**
 * Which raccoon each person on the street is drawn as.
 *
 * Everybody is a raccoon: they are the heart of the brand (the founder,
 * 22 December). Who they are comes from what they do, the role the
 * simulation gave them or the counter a keeper stands behind, and from their
 * own id, so somebody is the same raccoon every time they walk past.
 *
 * The tables are `CROWD_CASTING_*` in `packages/content`; a new model is a
 * new id there and nothing here.
 */

import {
  CROWD_CASTING_ANYONE,
  CROWD_CASTING_BY_ROLE,
  CROWD_CASTING_KEEPERS,
  CROWD_MODEL_DIR,
  CROWD_MODEL_IDS,
  KEEPERS_ONLY,
  CHARACTERS,
  isFlatmate,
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

/** Everybody a passer-by may be, in the roster's own order: never somebody the player lives with. */
export const PASSERS_BY: readonly CrowdModelId[] = CROWD_MODEL_IDS.filter(
  (model) => !KEEPERS_ONLY.has(model) && !isFlatmate(model),
);

function listFor(roleId: string | undefined): readonly CrowdCasting[] {
  const role = roleId === undefined ? undefined : CROWD_CASTING_BY_ROLE[roleId];
  return role ?? CROWD_CASTING_ANYONE;
}

/** The raccoon a keeper is, on the street and in his shop's sheet. */
export function keeperModel(keeperId: string): CrowdModelId {
  return castFor(`${KEEPER_PREFIX}${keeperId}`, undefined);
}

export function castFor(personId: string, roleId: string | undefined): CrowdModelId {
  if (personId.startsWith(KEEPER_PREFIX)) {
    const keeper = CROWD_CASTING_KEEPERS[personId.slice(KEEPER_PREFIX.length)];
    if (keeper !== undefined) return keeper;
  }
  return pick(listFor(roleId), hashUnit(personId));
}

/**
 * The same choice, but never a model somebody standing close by already is.
 *
 * Cast once, when a person first appears, against whoever is already drawn
 * near them, and kept from then on — a person never changes model in front
 * of you. Their role's own models are tried first, in an order of the
 * person's own, then everybody else; only if every one of them is taken
 * nearby does the first choice stand.
 */
export function castAvoiding(
  personId: string,
  roleId: string | undefined,
  avoid: ReadonlySet<CrowdModelId>,
): CrowdModelId {
  const first = castFor(personId, roleId);
  /* A keeper is a named regular behind their own counter: always the same raccoon. */
  if (personId.startsWith(KEEPER_PREFIX) || !avoid.has(first)) return first;
  const kin = PASSERS_BY;
  const start = Math.floor(hashUnit(`${personId}#again`) * Math.max(1, kin.length));
  const role = roleId === undefined ? undefined : CROWD_CASTING_BY_ROLE[roleId];
  const roleModels = (role ?? [])
    .map((entry) => entry.model)
    .filter((model) => kin.includes(model));
  const order = [...roleModels, ...kin.map((_, i) => kin[(start + i) % kin.length])];
  for (const model of order) if (model !== undefined && !avoid.has(model)) return model;
  return first;
}

/** The model's place in the far flipbook, which is laid out in content's order. */
export function modelIndex(model: CrowdModelId): number {
  return Math.max(0, CROWD_MODEL_IDS.indexOf(model));
}

/**
 * The full model: the cast's own record where there is one, so a new
 * playable raccoon drops in, and the crowd's folder for anybody else.
 */
export function nearUrl(model: CrowdModelId): string {
  const cast = CHARACTERS.find((character) => character.id === model)?.model;
  return cast ?? `${CROWD_MODEL_DIR}/${model}.glb`;
}

export function farUrl(model: CrowdModelId): string {
  return `${CROWD_MODEL_DIR}/crowd/${model}.glb`;
}
