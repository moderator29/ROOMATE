/**
 * Who each person is drawn as, and who of them comes in first.
 *
 * Everybody is cast once, in the order they stand in, against whoever is
 * near them already. Where a crowd comes after the door (`perf/AfterDoor.tsx`)
 * that is done before a file of it is asked for: the few nearest him are then
 * the first to be fetched and posed, and nobody changes when the rest join.
 */

import { AFTER_DOOR, CROWD_LOD, type CrowdModelId } from '@roomate/content';
import type { CrowdPerson } from '@roomate/sim';
import { castAvoiding, hashUnit } from './crowdCasting.ts';

export interface Drawn {
  facing: number;
  phase: number;
  model: CrowdModelId;
  /** Where they are drawn this frame: see `giveWay`. */
  readonly at: { x: number; z: number };
  /** How solid their far copy is (`farCopy.ts`); undefined until their first frame. */
  solid: number | undefined;
  /** Drawn as the thinned figure (`FarLite`) when they are not near. */
  thin: boolean;
}

export interface Casting {
  readonly people: readonly CrowdPerson[];
  readonly roles: ReadonlyMap<string, string>;
  /** Who the place has cast itself. */
  readonly cast: ReadonlyMap<string, CrowdModelId> | undefined;
  /** The raccoon the player is: nobody else is drawn as him. */
  readonly playerModel: CrowdModelId | null;
}

/** This person as they are drawn: found in `drawn`, or cast now and put there. */
export function drawnAs(
  person: CrowdPerson,
  { people, roles, cast, playerModel }: Casting,
  drawn: Map<string, Drawn>,
): Drawn {
  const known = drawn.get(person.id);
  if (known !== undefined) return known;
  /* Nobody is cast as the raccoon already standing next to them. */
  const nearby = new Set<CrowdModelId>(playerModel === null ? [] : [playerModel]);
  for (const other of people) {
    if (other.id === person.id) continue;
    const beside = drawn.get(other.id);
    if (beside === undefined) continue;
    if (Math.hypot(other.x - person.x, other.z - person.z) <= CROWD_LOD.castApartMetres)
      nearby.add(beside.model);
  }
  const made: Drawn = {
    facing: person.facing,
    phase: hashUnit(person.id) * CROWD_LOD.walkFrames,
    model: cast?.get(person.id) ?? castAvoiding(person.id, roles.get(person.id), nearby),
    at: { x: person.x, z: person.z },
    solid: undefined,
    thin: false,
  };
  drawn.set(person.id, made);
  return made;
}

/** The few who come in before the rest, and everybody's part, already given out. */
export interface FirstFew {
  readonly models: readonly CrowdModelId[];
  readonly drawn: Map<string, Drawn>;
}

/** The models of the nearest people: those in his picture before those who are not. */
export function firstFew(
  casting: Casting,
  viewer: { readonly x: number; readonly z: number },
  inPicture: (person: CrowdPerson) => boolean,
): FirstFew {
  const drawn = new Map<string, Drawn>();
  const all = casting.people.map((person) => ({
    model: drawnAs(person, casting, drawn).model,
    seen: inPicture(person),
    d: Math.hypot(person.x - viewer.x, person.z - viewer.z),
  }));
  all.sort((a, b) => Number(b.seen) - Number(a.seen) || a.d - b.d);
  const nearest = all.slice(0, AFTER_DOOR.nearestFirst).map(({ model }) => model);
  return { models: [...new Set(nearest)], drawn };
}
