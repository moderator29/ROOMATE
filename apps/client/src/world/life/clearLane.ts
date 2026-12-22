/**
 * The clear lane: whoever stops on a pavement stands against the wall.
 *
 * Two raccoons can always walk side by side from one end of a pavement to the
 * other (`PAVEMENT_ROOM.laneM`). The crowd's own minds stop where they are,
 * which is the middle of it, so this is the last word on where anybody who
 * has stopped is drawn: at the nearest free place along the wall that leaves
 * the lane open, back or nose to it, and people talking side by side. They
 * walk over to it and walk off again; nobody is moved at once in the picture.
 *
 * The places are worked out once from the street itself: the kerbs, the
 * walls, the counters and whatever stands on the pavement (`wallPlaces`).
 */

import { PAVEMENT_ROOM, RACCOON_WIDTH_M } from '@roomate/content';
import type { CrowdBlock, CrowdPerson } from '@roomate/sim';
import { clearWidth, type Slice, type Thing } from './pavementLane.ts';

export interface WallPlace {
  readonly x: number;
  readonly z: number;
  /** Radians: the way the wall is. */
  readonly wall: number;
}

/** Places to stand, in the order they come along each kerb. */
export function wallPlaces(
  slices: readonly Slice[],
  things: readonly Thing[],
  blocks: readonly CrowdBlock[],
  /** Kept free: doors, and where people wait to cross. Metres across. */
  keepClear: readonly Thing[],
): readonly WallPlace[] {
  return slices.flatMap((slice): readonly WallPlace[] => {
    const into = slice.deep - PAVEMENT_ROOM.wallM;
    const place = {
      x: slice.x + slice.in.x * into,
      z: slice.z + slice.in.z * into,
      wall: Math.atan2(slice.in.x, slice.in.z),
    };
    const body = { ...place, radius: RACCOON_WIDTH_M / 2 };
    const near = (t: Thing, room: number): boolean =>
      Math.hypot(t.x - place.x, t.z - place.z) < t.radius + room;
    if (keepClear.some((t) => near(t, 0)) || things.some((t) => near(t, body.radius))) return [];
    if (clearWidth(slice, [], [...things, body], blocks) < PAVEMENT_ROOM.laneM) return [];
    /* In front of a counter or a stall: the wall there is theirs. */
    const taken = clearWidth(
      { ...slice, ...at(slice, into - body.radius), deep: RACCOON_WIDTH_M },
      [],
      [],
      blocks,
    );
    return taken < RACCOON_WIDTH_M - 0.06 ? [] : [place];
  });
}

const at = (slice: Slice, into: number): { readonly x: number; readonly z: number } => ({
  x: slice.x + slice.in.x * into,
  z: slice.z + slice.in.z * into,
});

/** How fast anybody steps over to the wall and off it, metres a second. */
const STEP_MPS = 1.2;
/** Nobody is sent further than this for a place, metres. */
const REACH_M = 14;
/** Two places this near along the wall are side by side, metres. */
const BESIDE_M = 1.1;
/** This close to it, they are there. */
const THERE_M = 0.04;
const STILL_MPS = 0.05;

interface Standing {
  place: number;
  /** How far off their own spot they are drawn, metres. */
  x: number;
  z: number;
  here: boolean;
}

export interface ClearLane {
  /** Moves whoever has stopped to the wall, in place in `people`. */
  step(people: CrowdPerson[], dt: number): void;
}

/** Whoever stands where they stand for a reason of the street's own: seated, serving, served, or at a zebra's own kerb. */
const settled = (person: CrowdPerson): boolean =>
  person.activity === 'sitting' ||
  person.activity === 'queuing' ||
  (person.reason === 'crossing' && person.id.startsWith('passer:')) ||
  /^(keeper-|queue:|snow-feud:)/.test(person.id);

export function createClearLane(places: readonly WallPlace[]): ClearLane {
  const standing = new Map<string, Standing>();
  const taken = new Map<number, string>();
  let seen: ReadonlySet<string> = new Set();

  const free = (i: number): boolean => places[i] !== undefined && !taken.has(i);

  /** The nearest run of `room` free places side by side, by its first. */
  const nearest = (x: number, z: number, room: number): number | null => {
    let best: number | null = null;
    let bestM = REACH_M;
    places.forEach((place, i) => {
      const away = Math.hypot(place.x - x, place.z - z);
      if (away >= bestM) return;
      for (let k = 0; k < room; k += 1) {
        const one = places[i + k];
        const before = places[i + k - 1];
        if (one === undefined || !free(i + k)) return;
        if (
          k > 0 &&
          before !== undefined &&
          Math.hypot(one.x - before.x, one.z - before.z) > BESIDE_M
        )
          return;
      }
      best = i;
      bestM = away;
    });
    return best;
  };

  const leave = (id: string, one: Standing): void => {
    if (taken.get(one.place) === id) taken.delete(one.place);
    one.place = -1;
  };

  return {
    step(people, dt) {
      for (const one of standing.values()) one.here = false;
      const talking = new Map<string, CrowdPerson[]>();
      for (const person of people)
        if (person.talk !== undefined && person.speed < STILL_MPS && !settled(person))
          talking.set(person.talk.id, [...(talking.get(person.talk.id) ?? []), person]);

      people.forEach((person, i) => {
        const stopped = person.speed < STILL_MPS && !settled(person);
        let one = standing.get(person.id);
        if (!stopped && one === undefined) return;
        one ??= { place: -1, x: 0, z: 0, here: true };
        one.here = true;
        standing.set(person.id, one);
        const group =
          stopped && person.talk !== undefined ? (talking.get(person.talk.id) ?? []) : [];
        if (!stopped) leave(person.id, one);
        else if (one.place < 0) {
          /* A group takes its places together, side by side; one by one if there is no such run. */
          const mates = group.length > 1 ? group : [person];
          const run = nearest(person.x, person.z, mates.length);
          const spot = run ?? nearest(person.x, person.z, 1);
          if (spot !== null) {
            const all = run === null ? [person] : mates;
            all.forEach((mate, k) => {
              const theirs = standing.get(mate.id) ?? { place: -1, x: 0, z: 0, here: true };
              if (theirs.place >= 0) return;
              theirs.place = spot + k;
              taken.set(spot + k, mate.id);
              standing.set(mate.id, theirs);
            });
          }
        }
        const place = places[one.place];
        const toX = (place === undefined ? 0 : place.x - person.x) - one.x;
        const toZ = (place === undefined ? 0 : place.z - person.z) - one.z;
        const far = Math.hypot(toX, toZ);
        /* Standing there when first seen: at the wall from the start. */
        const share = !seen.has(person.id) || far <= STEP_MPS * dt ? 1 : (STEP_MPS * dt) / far;
        one.x += toX * share;
        one.z += toZ * share;
        if (!stopped && Math.hypot(one.x, one.z) < THERE_M) {
          standing.delete(person.id);
          return;
        }
        const x = person.x + one.x;
        const z = person.z + one.z;
        if (!stopped) {
          people[i] = { ...person, x, z };
          return;
        }
        if (share < 1) {
          people[i] = {
            ...person,
            x,
            z,
            speed: STEP_MPS,
            activity: 'walking',
            facing: Math.atan2(toX, toZ),
          };
          return;
        }
        people[i] = { ...person, x, z, facing: facingAt(person, place, group, standing, places) };
      });
      seen = new Set(people.map(({ id }) => id));
      for (const [id, one] of standing)
        if (!one.here) {
          leave(id, one);
          standing.delete(id);
        }
    },
  };
}

/** To whoever they are talking to; else their own way, unless that is a nose against the bricks. */
function facingAt(
  person: CrowdPerson,
  place: WallPlace | undefined,
  group: readonly CrowdPerson[],
  standing: ReadonlyMap<string, Standing>,
  places: readonly WallPlace[],
): number {
  if (place === undefined) return person.facing;
  const others = group.flatMap((mate) => {
    const spot = mate.id === person.id ? undefined : places[standing.get(mate.id)?.place ?? -1];
    return spot === undefined ? [] : [spot];
  });
  if (others.length > 0) {
    const x = others.reduce((sum, o) => sum + o.x, 0) / others.length;
    const z = others.reduce((sum, o) => sum + o.z, 0) / others.length;
    if (Math.hypot(x - place.x, z - place.z) > 0.1) return Math.atan2(x - place.x, z - place.z);
    return place.wall + Math.PI;
  }
  if (person.reason === 'window') return place.wall;
  const intoWall = Math.cos(person.facing - place.wall) > 0.5;
  return intoWall ? place.wall + Math.PI : person.facing;
}
