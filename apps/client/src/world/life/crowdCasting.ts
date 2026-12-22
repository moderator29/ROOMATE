/**
 * What each person on the street is, and which model they are drawn as.
 *
 * Two decisions, in this order. **Species** first, from `CROWD_KINDS`'
 * weights: roughly a quarter of a pavement is the cast's own raccoons and
 * the rest are townsfolk, which is `docs/DIRECTIVE.md` §1.1 — the raccoons
 * are selectable player characters, not the entire population, so a street
 * of the player's own species alone reads as a cast rather than a city. **Model**
 * second, within that species, from what they do: the role the simulation
 * gave them, or the counter a keeper stands behind.
 *
 * Both are drawn from the person's own id, so somebody is the same
 * townsperson every time they walk past.
 *
 * The tables are `CROWD_CASTING_*` and `CROWD_MODEL_SPECIES` in
 * `packages/content`; a new model is a new id there and nothing here.
 *
 * Why the species is decided here rather than carried on the person: the
 * simulation already draws a `CrowdKind` per citizen, but `CrowdPerson`
 * does not carry it to the renderer, and the only thing the sim's own pick
 * changes is a build multiplier that arrives separately in `person.look`.
 * Surfacing `kind` on `CrowdPerson` would let the two picks become one; it
 * is a change in `packages/sim` and is noted for whoever owns that file.
 */

import {
  CROWD_CASTING_ANYONE,
  CROWD_CASTING_BY_ROLE,
  CROWD_CASTING_KEEPERS,
  CROWD_MODEL_DIR,
  CROWD_MODEL_IDS,
  CROWD_MODEL_SPECIES,
  CROWD_SPECIES_WEIGHTS,
  CHARACTERS,
  residentById,
  type CrowdCasting,
  type CrowdModelId,
  type CrowdSpecies,
} from '@roomate/content';
import { RESIDENT_PREFIX } from '@roomate/sim';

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

const SPECIES: readonly CrowdSpecies[] = ['raccoon', 'townsfolk'];

/** Everybody of one species, in the roster's own order. */
export function modelsOf(species: CrowdSpecies): readonly CrowdModelId[] {
  return CROWD_MODEL_IDS.filter((model) => CROWD_MODEL_SPECIES[model] === species);
}

/**
 * What this person is: raccoon or townsperson, by the weights in
 * `CROWD_KINDS`. A roll of their own, so species and model are independent
 * and a role's third choice is not always the same species.
 */
export function speciesFor(personId: string): CrowdSpecies {
  const total = SPECIES.reduce((sum, name) => sum + CROWD_SPECIES_WEIGHTS[name], 0);
  let left = hashUnit(`${personId}#species`) * total;
  for (const name of SPECIES) {
    left -= CROWD_SPECIES_WEIGHTS[name];
    if (left < 0) return name;
  }
  return 'raccoon';
}

/** A role's models of one species, or that species' whole roster. */
function listFor(species: CrowdSpecies, roleId: string | undefined): readonly CrowdCasting[] {
  const role = roleId === undefined ? undefined : CROWD_CASTING_BY_ROLE[roleId];
  const theirs = (role ?? CROWD_CASTING_ANYONE).filter(
    (entry) => CROWD_MODEL_SPECIES[entry.model] === species,
  );
  if (theirs.length > 0) return theirs;
  return modelsOf(species).map((model) => ({ model, weight: 1 }));
}

export function castFor(personId: string, roleId: string | undefined): CrowdModelId {
  if (personId.startsWith(KEEPER_PREFIX)) {
    const keeper = CROWD_CASTING_KEEPERS[personId.slice(KEEPER_PREFIX.length)];
    if (keeper !== undefined) return keeper;
  }
  return pick(listFor(speciesFor(personId), roleId), hashUnit(personId));
}

/**
 * The same choice, but never a model somebody standing close by already is.
 *
 * Cast once, when a person first appears, against whoever is already drawn
 * near them, and kept from then on — a person never changes model in front
 * of you. The second choice stays inside their own species: a townsperson
 * standing next to another townsperson becomes a different townsperson, not
 * a raccoon, or the mix on the pavement would drift every time two people
 * met. Their role's own models are tried first, in an order of the person's
 * own, then the rest of their species; only if every one of them is taken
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
  const kin = modelsOf(speciesFor(personId));
  const start = Math.floor(hashUnit(`${personId}#again`) * Math.max(1, kin.length));
  const role = roleId === undefined ? undefined : CROWD_CASTING_BY_ROLE[roleId];
  const roleModels = (role ?? [])
    .map((entry) => entry.model)
    .filter((model) => kin.includes(model));
  const order = [...roleModels, ...kin.map((_, i) => kin[(start + i) % kin.length])];
  for (const model of order) if (model !== undefined && !avoid.has(model)) return model;
  return first;
}

/**
 * The one raccoon a resident is, or null for anybody else. Never the
 * player's own: their understudy plays them then.
 */
export function residentModel(
  personId: string,
  playerModel: CrowdModelId | null,
): CrowdModelId | null {
  if (!personId.startsWith(RESIDENT_PREFIX)) return null;
  const def = residentById(personId.slice(RESIDENT_PREFIX.length));
  if (def === undefined) return null;
  return def.model === playerModel ? def.understudy : def.model;
}

/** The model's place in the far flipbook, which is laid out in content's order. */
export function modelIndex(model: CrowdModelId): number {
  return Math.max(0, CROWD_MODEL_IDS.indexOf(model));
}

/**
 * The full model: the cast's own record where there is one, so a new
 * playable raccoon drops in, and the species' own folder for everybody
 * else — the townsfolk are not in the character roster, because nobody
 * plays them.
 */
export function nearUrl(model: CrowdModelId): string {
  const cast = CHARACTERS.find((character) => character.id === model)?.model;
  return cast ?? `${CROWD_MODEL_DIR[CROWD_MODEL_SPECIES[model]]}/${model}.glb`;
}

export function farUrl(model: CrowdModelId): string {
  return `${CROWD_MODEL_DIR[CROWD_MODEL_SPECIES[model]]}/crowd/${model}.glb`;
}
