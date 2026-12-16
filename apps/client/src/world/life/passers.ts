/**
 * Passers-by round the camera (`CITY_PASSERS`): the people who are simply
 * out, walking the pavements in ones, twos and threes, both ways, stopping
 * at a window and talking while they look. The townsfolk with routines
 * (`stepCrowd`) are spread over a whole district; these are kept within
 * `releaseM` of the player, so the street the camera sees is the busy one.
 *
 * - Each group walks one pavement ring at its own pace, on its own side for
 *   its direction, so the two flows pass rather than meet.
 * - A group that falls out of range goes, and a group comes back on a
 *   pavement `spawnM` out: far enough that it arrives as a small far
 *   figure, not under the camera. The first frame fills the whole circle.
 * - How many are out follows `CROWD_DENSITY_BY_HOUR`, decided as a group
 *   comes back, so nobody vanishes in sight when the hour turns.
 * - Nobody is drawn in a stall, a parked car, a moving vehicle or a cast
 *   member: the same `outOfBlocks`, `clearOfVehicles`, `clearOfCast` the
 *   townsfolk answer to.
 *
 * Seeded: the same district, the same street.
 */

import { CITY_PASSERS, CROWD_DENSITY_BY_HOUR, SNOW_CREW } from '@roomate/content';
import {
  clearOfCast,
  clearOfVehicles,
  createRng,
  makeCitizens,
  nextRandom,
  outOfBlocks,
  seedFromString,
  type CitizenLook,
  type CrowdCastSpot,
  type CrowdGround,
  type CrowdPerson,
  type CrowdVehicle,
  type RngState,
} from '@roomate/sim';

const P = CITY_PASSERS;
const DENSIEST = Math.max(...CROWD_DENSITY_BY_HOUR);
/** Points sampled along every ring this often, for choosing where a group comes back. */
const SAMPLE_M = 4;

interface Ring {
  /** Closed: the first point repeated at the end. */
  readonly points: readonly { readonly x: number; readonly z: number }[];
  /** Metres from the start to each point. */
  readonly at: readonly number[];
  readonly length: number;
  readonly cx: number;
  readonly cz: number;
}

interface Group {
  ring: number;
  s: number;
  dir: 1 | -1;
  pace: number;
  size: number;
  lane: number;
  /** Seconds left at a window, or 0 while walking. */
  stopped: number;
  /** Not out this hour: kept, unseen, until it comes back. */
  out: boolean;
  /** Bumped each time the group comes back, so its people are new people. */
  visit: number;
  /** In the snow, one of the crew pushing a grit bin along the pavement. */
  gritter: boolean;
}

type Live = { -readonly [K in keyof CrowdPerson]: CrowdPerson[K] };

export interface Passers {
  /** Everybody on show now. Rewritten in place by `step`. */
  readonly people: CrowdPerson[];
  /** The most people this can ever show: the crowd's spare instances. */
  readonly capacity: number;
  step(input: {
    readonly dt: number;
    readonly hour: number;
    readonly viewer: { readonly x: number; readonly z: number };
    readonly vehicles: readonly CrowdVehicle[];
    readonly cast: readonly CrowdCastSpot[];
    /** The weather's share of the hour's people, and its pace: fewer and quicker in the rain. */
    readonly weather: { readonly density: number; readonly pace: number };
    /** Snow on the ground: the grit crew is out. */
    readonly snow: boolean;
    /** Raining: everybody hurries in close under the awnings, and nobody stops. */
    readonly wet?: boolean;
  }): void;
}

function ringOf(points: readonly { readonly x: number; readonly z: number }[]): Ring | null {
  const first = points[0];
  if (first === undefined || points.length < 3) return null;
  const closed = [...points, first];
  const at = [0];
  let length = 0;
  for (let i = 1; i < closed.length; i += 1) {
    const a = closed[i - 1];
    const b = closed[i];
    if (a !== undefined && b !== undefined) length += Math.hypot(b.x - a.x, b.z - a.z);
    at.push(length);
  }
  const cx = points.reduce((sum, p) => sum + p.x, 0) / points.length;
  const cz = points.reduce((sum, p) => sum + p.z, 0) / points.length;
  return length > 0 ? { points: closed, at, length, cx, cz } : null;
}

/** Where `s` metres round a ring is, and the way along it there (unit tangent). */
function along(ring: Ring, s: number, out: { x: number; z: number; tx: number; tz: number }): void {
  const m = ((s % ring.length) + ring.length) % ring.length;
  let lo = 0;
  let hi = ring.at.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if ((ring.at[mid] ?? 0) <= m) lo = mid;
    else hi = mid;
  }
  const a = ring.points[lo];
  const b = ring.points[lo + 1] ?? a;
  if (a === undefined || b === undefined) return;
  const span = (ring.at[lo + 1] ?? 0) - (ring.at[lo] ?? 0);
  const k = span > 0 ? (m - (ring.at[lo] ?? 0)) / span : 0;
  out.x = a.x + (b.x - a.x) * k;
  out.z = a.z + (b.z - a.z) * k;
  out.tx = span > 0 ? (b.x - a.x) / span : 1;
  out.tz = span > 0 ? (b.z - a.z) / span : 0;
}

export function createPassers(seed: string, ground: CrowdGround): Passers {
  const rings = ground.ways.flatMap((way) => {
    const ring = ringOf(way.points);
    return ring === null ? [] : [ring];
  });
  const samples: { ring: number; s: number; x: number; z: number }[] = [];
  rings.forEach((ring, index) => {
    for (let s = 0; s < ring.length; s += SAMPLE_M) {
      const at = { x: 0, z: 0, tx: 0, tz: 0 };
      along(ring, s, at);
      samples.push({ ring: index, s, x: at.x, z: at.z });
    }
  });
  const most = P.groups * 3;
  const looks: readonly CitizenLook[] = makeCitizens(`${seed}:passers`, ground, 128).map(
    (c) => c.look,
  );
  let rng: RngState = createRng(seedFromString(`${seed}:passers`));
  const roll = (): number => {
    const next = nextRandom(rng);
    rng = next.state;
    return next.value;
  };
  const groups: Group[] = [];
  const records = new Map<string, Live>();
  const people: CrowdPerson[] = [];
  const at = { x: 0, z: 0, tx: 0, tz: 0 };
  let started = false;

  /** Somewhere on a pavement `min` to `max` metres from the viewer, or null. */
  const placeAt = (
    group: Group,
    viewer: { x: number; z: number },
    min: number,
    max: number,
  ): boolean => {
    for (let tries = 0; tries < 24; tries += 1) {
      const sample = samples[Math.floor(roll() * samples.length)];
      if (sample === undefined) return false;
      const d = Math.hypot(sample.x - viewer.x, sample.z - viewer.z);
      if (d < min || d > max) continue;
      group.ring = sample.ring;
      group.s = sample.s + roll() * SAMPLE_M;
      return true;
    }
    return false;
  };

  let density = 1;
  let paceScale = 1;
  let snowing = false;
  let raining = false;

  const renew = (group: Group, index: number, hour: number): void => {
    const share =
      ((CROWD_DENSITY_BY_HOUR[((Math.floor(hour) % 24) + 24) % 24] ?? 0) / DENSIEST) * density;
    group.gritter = snowing && index < SNOW_CREW.gritters;
    group.out = !group.gritter && roll() > share;
    group.dir = roll() < 0.5 ? 1 : -1;
    group.pace = group.gritter
      ? SNOW_CREW.gritPace
      : (P.pace.min + (P.pace.max - P.pace.min) * roll()) * paceScale;
    const r = roll();
    group.size = group.gritter
      ? 1
      : r < (P.sizes[0] ?? 1)
        ? 1
        : r < (P.sizes[0] ?? 1) + (P.sizes[1] ?? 0)
          ? 2
          : 3;
    group.lane = group.dir * P.laneM + (roll() - 0.5) * 2 * P.laneJitterM;
    /* While out, `stopped` counts down to asking again. */
    group.stopped = group.out ? P.outSeconds : 0;
    group.visit += 1;
  };

  const personFor = (id: string, index: number): Live | null => {
    let person = records.get(id);
    if (person === undefined) {
      const look = looks[Math.floor(roll() * looks.length)] ?? looks[0];
      if (look === undefined) return null;
      person = {
        id,
        index,
        tier: 'middle',
        x: 0,
        z: 0,
        facing: 0,
        speed: 0,
        activity: 'walking',
        look,
        workwear: null,
        seatY: null,
        reason: null,
      };
      records.set(id, person);
    }
    return person;
  };

  return {
    people,
    capacity: most,
    step({ dt, hour, viewer, vehicles, cast, weather, snow, wet = false }) {
      raining = wet;
      if (rings.length === 0) return;
      density = weather.density;
      paceScale = weather.pace;
      snowing = snow;
      if (!started) {
        started = true;
        for (let g = 0; g < P.groups; g += 1) {
          const group: Group = {
            ring: 0,
            s: 0,
            dir: 1,
            pace: 1,
            size: 1,
            lane: 0,
            stopped: 0,
            out: false,
            visit: 0,
            gritter: false,
          };
          renew(group, g, hour);
          if (!placeAt(group, viewer, 0, P.releaseM)) group.out = true;
          groups.push(group);
        }
      }
      people.length = 0;
      const live = new Set<string>();
      groups.forEach((group, g) => {
        const ring = rings[group.ring];
        if (ring === undefined) return;
        along(ring, group.s, at);
        if (group.out) {
          /* Not out this hour: ask again in a while, not every frame. */
          group.stopped -= dt;
          if (group.stopped > 0) return;
          renew(group, g, hour);
          if (!placeAt(group, viewer, P.spawnM.min, P.spawnM.max)) group.out = true;
          return;
        }
        if (Math.hypot(at.x - viewer.x, at.z - viewer.z) > P.releaseM) {
          renew(group, g, hour);
          if (!placeAt(group, viewer, P.spawnM.min, P.spawnM.max)) group.out = true;
          return;
        }
        if (group.stopped > 0) {
          group.stopped = Math.max(0, group.stopped - dt);
        } else {
          group.s += group.dir * group.pace * dt;
          if (!group.gritter && !raining && roll() < P.windowPerSecond * dt) {
            group.stopped =
              P.windowSeconds.min + (P.windowSeconds.max - P.windowSeconds.min) * roll();
          }
        }
        along(ring, group.s, at);
        const tx = at.tx * group.dir;
        const tz = at.tz * group.dir;
        /* Right of the way they walk: (tz, -tx). */
        const nx = tz;
        const nz = -tx;
        /* Towards the block the ring goes round: the shop fronts. */
        const inward = (ring.cx - at.x) * nx + (ring.cz - at.z) * nz > 0 ? 1 : -1;
        const stopped = group.stopped > 0;
        const ids: string[] = [];
        for (let m = 0; m < group.size; m += 1)
          ids.push(`passer:${String(g)}:${String(group.visit)}:${String(m)}`);
        const talk =
          stopped && group.size > 1 ? { id: ids[0] ?? '', members: [...ids].sort() } : undefined;
        for (let m = 0; m < group.size; m += 1) {
          const id = ids[m] ?? '';
          const side = group.size === 1 ? 0 : m === 2 ? 0 : m === 0 ? -0.5 : 0.5;
          const back = m === 2 ? P.behindM : 0;
          let lateral = group.lane + side * P.besideM;
          if (raining && !group.gritter) {
            lateral = inward * P.rainInM + group.lane * P.rainLaneShare + side * P.besideM;
          }
          if (stopped) lateral += inward * P.windowStepM;
          let x = at.x + nx * lateral - tx * back;
          let z = at.z + nz * lateral - tz * back;
          const outOf = outOfBlocks(ground.blocks, x, z);
          const clearCast = clearOfCast(cast, outOf.x, outOf.z);
          const clear = clearOfVehicles(vehicles, clearCast.x, clearCast.z);
          x = clear.x;
          z = clear.z;
          const person = personFor(id, 20_000 + g * 3 + m);
          if (person === null) continue;
          person.x = x;
          person.z = z;
          person.speed = stopped ? 0 : group.pace;
          person.workwear = group.gritter ? SNOW_CREW.workwear : null;
          if (group.gritter) person.carry = 'grit';
          else delete person.carry;
          person.activity =
            stopped && group.size > 1 ? 'talking' : stopped ? 'standing' : 'walking';
          person.reason = stopped ? 'window' : null;
          if (stopped) {
            /* Facing the window, a little turned towards each other when talking. */
            person.facing =
              Math.atan2(nx * inward, nz * inward) + (group.size > 1 ? side * 0.6 : 0);
          } else {
            person.facing = Math.atan2(tx, tz);
          }
          if (talk === undefined) delete person.talk;
          else person.talk = talk;
          people.push(person);
          live.add(id);
        }
      });
      if (records.size > most * 3) {
        for (const id of records.keys()) if (!live.has(id)) records.delete(id);
      }
    },
  };
}
