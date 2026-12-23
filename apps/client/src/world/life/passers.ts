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
 *   member: the same `outOfBlocks` and `standClear`
 *   the townsfolk answer to.
 *
 * - At a corner or a mid-block zebra, some groups cross (`PASSER_CROSSING`):
 *   to the kerb, waiting there facing the far side until the junction's
 *   walking figure shows (`secondsUntilWalk`) or, at a plain zebra, after a
 *   look each way; then over on the zebra to the far pavement, hurrying if
 *   the figure starts to flash. Nobody steps out on the flash or the red,
 *   and nobody turns back half way: whoever is on the road finishes.
 *
 * Seeded: the same district, the same street.
 */

import { CITY_PASSERS, CROWD_DENSITY_BY_HOUR, PASSER_CROSSING, SNOW_CREW } from '@roomate/content';
import {
  createRng,
  makeCitizens,
  nextRandom,
  outOfBlocks,
  standClear,
  secondsUntilWalk,
  signalAt,
  seedFromString,
  type CitizenLook,
  type CrowdCastSpot,
  type CrowdGround,
  type CrowdPerson,
  type CrowdVehicle,
  type Pastime,
  type RngState,
} from '@roomate/sim';

const P = CITY_PASSERS;
const X = PASSER_CROSSING;

/** A zebra, as the passers walk it: its two kerbs and the pavement each is on. */
export interface PasserCrossing {
  readonly a: { readonly x: number; readonly z: number };
  readonly b: { readonly x: number; readonly z: number };
  /** The junction whose walking figure governs it, or null at a plain zebra. */
  readonly nodeId: string | null;
}

interface Kerb {
  readonly crossing: number;
  /** The kerb end a group on this ring stands at, and the far one. */
  readonly near: { readonly x: number; readonly z: number };
  readonly far: { readonly x: number; readonly z: number };
  readonly s: number;
  readonly farRing: number;
  readonly farS: number;
}

/** A group on its way over: to the kerb, waiting there, or on the zebra. */
interface Crossing {
  readonly kerb: Kerb;
  /** Which of the kerb's waiting places is theirs (`PASSER_CROSSING.waits`). */
  readonly wait: number;
  stage: 'kerb' | 'wait' | 'over';
  from: { x: number; z: number };
  /** Metres covered of the current stage's straight line. */
  done: number;
  /** At a plain zebra: seconds of looking each way left. */
  look: number;
}
/** Slower than this, metres a second, is standing. */
const STILL_MPS = 0.05;
const NO_CAST: readonly CrowdCastSpot[] = [];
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
  /** Coming home with it: only those out on his pavement when he arrives. */
  carry: Pastime | null;
  /** On the way across a road, or null on the pavement. */
  cross: Crossing | null;
}

type Live = { -readonly [K in keyof CrowdPerson]: CrowdPerson[K] };

export interface Passers {
  /** Everybody on show now. Rewritten in place by `step`. */
  readonly people: CrowdPerson[];
  /** The most people this can ever show: the crowd's spare instances. */
  readonly capacity: number;
  step(input: {
    readonly dt: number;
    /** The player can see the world: false while it is still behind the loading card. */
    readonly shown?: boolean;
    /** Which way the picture looks, flat on the ground: whoever is out when he arrives is out there. */
    readonly look?: { readonly x: number; readonly z: number };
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
    /** Signal seconds now (`signalSeconds`), for the walking figures. Left out, no crossing waits. */
    readonly signalClock?: number;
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

/** The nearest point of any ring to `p`: which ring, how far round, and how far off. */
function nearestOnRings(
  rings: readonly Ring[],
  p: { readonly x: number; readonly z: number },
): { ring: number; s: number; d: number } {
  let best = { ring: -1, s: 0, d: Infinity };
  rings.forEach((ring, index) => {
    for (let i = 1; i < ring.points.length; i += 1) {
      const a = ring.points[i - 1];
      const b = ring.points[i];
      if (a === undefined || b === undefined) continue;
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len2 = dx * dx + dz * dz;
      const k =
        len2 > 0 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / len2)) : 0;
      const d = Math.hypot(a.x + dx * k - p.x, a.z + dz * k - p.z);
      if (d < best.d) best = { ring: index, s: (ring.at[i - 1] ?? 0) + Math.sqrt(len2) * k, d };
    }
  });
  return best;
}

/**
 * A step aside for the player: somebody walking at him along (tx, tz) eases
 * out to a shoulder's width as they come up and back as they pass, on
 * whichever side of him they already were.
 */
export function roundPlayer(
  player: { readonly x: number; readonly z: number },
  x: number,
  z: number,
  tx: number,
  tz: number,
): { readonly x: number; readonly z: number } {
  const dx = x - player.x;
  const dz = z - player.z;
  const ahead = Math.abs(dx * tx + dz * tz);
  const side = dx * tz - dz * tx;
  if (ahead >= P.playerFromM || Math.abs(side) >= P.playerM) return { x, z };
  const t = 1 - ahead / P.playerFromM;
  /* All the way out for the last stride before him, not only level with him. */
  const ease = Math.min(1, t * 1.6);
  const by = ((side < 0 ? -P.playerM : P.playerM) - side) * ease * ease * (3 - 2 * ease);
  return { x: x + tz * by, z: z - tx * by };
}

export function createPassers(
  seed: string,
  ground: CrowdGround,
  crossings: readonly PasserCrossing[] = [],
): Passers {
  const rings = ground.ways.flatMap((way) => {
    const ring = ringOf(way.points);
    return ring === null ? [] : [ring];
  });
  /* Every zebra both of whose kerbs are on a pavement ring, from each side. */
  const kerbsOf: Kerb[][] = rings.map(() => []);
  crossings.forEach((crossing, index) => {
    const a = nearestOnRings(rings, crossing.a);
    const b = nearestOnRings(rings, crossing.b);
    if (a.ring < 0 || b.ring < 0 || a.ring === b.ring) return;
    if (a.d > X.reachM || b.d > X.reachM) return;
    kerbsOf[a.ring]?.push({
      crossing: index,
      near: crossing.a,
      far: crossing.b,
      s: a.s,
      farRing: b.ring,
      farS: b.s,
    });
    kerbsOf[b.ring]?.push({
      crossing: index,
      near: crossing.b,
      far: crossing.a,
      s: b.s,
      farRing: a.ring,
      farS: a.s,
    });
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
  let seen = false;

  /** Somewhere on a pavement `min` to `max` metres from the viewer, or null. */
  const placeAt = (
    group: Group,
    viewer: { x: number; z: number },
    min: number,
    max: number,
  ): boolean => {
    const inView = roll() < P.inViewShare;
    for (let tries = 0; tries < 48; tries += 1) {
      const sample = samples[Math.floor(roll() * samples.length)];
      if (sample === undefined) return false;
      const d = Math.hypot(sample.x - viewer.x, sample.z - viewer.z);
      if (d < min || d > max) continue;
      /* On a street that runs past him: near him one way, however far the other. */
      const off = Math.min(Math.abs(sample.x - viewer.x), Math.abs(sample.z - viewer.z));
      if (inView && tries < 36 && off > P.inViewM) continue;
      group.ring = sample.ring;
      group.s = sample.s + roll() * SAMPLE_M;
      return true;
    }
    return false;
  };

  /** On the player's own pavement, a short way off, one coming and the next going. */
  const welcome = (
    group: Group,
    viewer: { x: number; z: number },
    host: number,
    look: { x: number; z: number } | undefined,
  ): void => {
    const near = samples.filter((sample) => {
      const dx = Math.abs(sample.x - viewer.x);
      const dz = Math.abs(sample.z - viewer.z);
      const along = Math.max(dx, dz);
      if (
        look !== undefined &&
        (sample.x - viewer.x) * look.x + (sample.z - viewer.z) * look.z <= 0
      )
        return false;
      return Math.min(dx, dz) < P.welcome.acrossM && along > P.welcome.min && along < P.welcome.max;
    });
    /* Nearest first: the first of them is a few steps off, the last at the lit shops. */
    const off = (sample: { x: number; z: number }): number =>
      Math.hypot(sample.x - viewer.x, sample.z - viewer.z);
    near.sort((a, b) => off(a) - off(b));
    const sample = near[Math.floor(((host + roll()) / P.welcome.groups) * near.length)];
    if (sample === undefined) return;
    group.ring = sample.ring;
    group.s = sample.s;
    group.out = false;
    group.stopped = 0;
    /* All but one come towards him, on the kerb side, where he does not hide them. */
    const ring = rings[sample.ring];
    if (ring === undefined) return;
    along(ring, sample.s, at);
    const towards = (viewer.x - at.x) * at.tx + (viewer.z - at.z) * at.tz > 0 ? 1 : -1;
    group.dir = (host === 1) === (towards === 1) ? -1 : 1;
    group.lane = group.dir * P.welcome.laneM;
    group.cross = null;
    group.carry = P.welcome.carry[host % P.welcome.carry.length] ?? null;
    /* New people: whoever was out behind the card does not have to walk there first. */
    group.visit += 1;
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
    group.cross = null;
    group.carry = null;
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

  /** How fast, and which way, the last one `placed` really went: somebody told to stand may still be walking up. */
  const walked = { pace: 0, facing: 0 };

  /**
   * One of a group, where their line puts them once they are clear of
   * everything, and walked there: `stride` for the way they were going and a
   * side step at `giveWayMps` on top. Put there at once, they jumped a metre
   * at every corner and whenever somebody they gave room to turned.
   */
  const placed = (
    id: string,
    index: number,
    lineX: number,
    lineZ: number,
    stride: number,
    dt: number,
    vehicles: readonly CrowdVehicle[],
    cast: readonly CrowdCastSpot[],
  ): Live | null => {
    const isNew = !records.has(id);
    const person = personFor(id, index);
    if (person === null) return null;
    const outOf = outOfBlocks(ground.blocks, lineX, lineZ);
    let { x, z } = standClear(ground.blocks, vehicles, cast, outOf.x, outOf.z);
    if (!isNew) {
      const dx = x - person.x;
      const dz = z - person.z;
      const far = Math.hypot(dx, dz);
      const most = stride + P.giveWayMps * dt;
      if (far > most) {
        const kept = outOfBlocks(
          ground.blocks,
          person.x + (dx / far) * most,
          person.z + (dz / far) * most,
        );
        /* Held up against a stall or a parked car his line goes through: he is let past it. */
        const held = Math.hypot(kept.x - person.x, kept.z - person.z) < most * P.heldShare;
        if (!held) ({ x, z } = standClear(ground.blocks, vehicles, NO_CAST, kept.x, kept.z));
      }
    }
    const pace = isNew || dt <= 0 ? 0 : Math.hypot(x - person.x, z - person.z) / dt;
    walked.pace = pace > STILL_MPS ? pace : 0;
    if (walked.pace > 0) walked.facing = Math.atan2(x - person.x, z - person.z);
    person.x = x;
    person.z = z;
    return person;
  };

  const live = new Set<string>();

  /** Where a group stands at either end of its way over: on the right, and back from the kerb while it waits. */
  const kerbSpot = (cross: Crossing, at: 'near' | 'far'): { x: number; z: number } => {
    const { near, far } = cross.kerb;
    const len = Math.hypot(far.x - near.x, far.z - near.z) || 1;
    const dx = (far.x - near.x) / len;
    const dz = (far.z - near.z) / len;
    const { right = 0, back = 0 } = X.waits[cross.wait] ?? {};
    const off = at === 'near' ? back : 0;
    const end = cross.kerb[at];
    return { x: end.x + dz * right - dx * off, z: end.z - dx * right - dz * off };
  };

  /** The first waiting place at a kerb nobody is on or on their way to, or -1. */
  const freeWait = (kerb: Kerb): number =>
    X.waits.findIndex(
      (_, wait) =>
        !groups.some(
          ({ cross }) =>
            cross !== null &&
            cross.stage !== 'over' &&
            cross.kerb.crossing === kerb.crossing &&
            cross.kerb.near === kerb.near &&
            cross.wait === wait,
        ),
    );

  /** A group that has just walked past a zebra's kerb may decide to cross there. */
  const maybeCross = (group: Group, ring: Ring, before: number): void => {
    const kerbs = kerbsOf[group.ring];
    if (kerbs === undefined || kerbs.length === 0) return;
    const L = ring.length;
    const mod = (v: number): number => ((v % L) + L) % L;
    const [from, to] = group.dir > 0 ? [before, group.s] : [group.s, before];
    const span = mod(to - from);
    for (const kerb of kerbs) {
      if (mod(kerb.s - from) > span) continue;
      if (roll() >= X.chance) return;
      const wait = freeWait(kerb);
      if (wait < 0) return;
      along(ring, group.s, at);
      group.cross = {
        kerb,
        wait,
        stage: 'kerb',
        from: { x: at.x, z: at.z },
        done: 0,
        look: X.lookSeconds.min + (X.lookSeconds.max - X.lookSeconds.min) * roll(),
      };
      return;
    }
  };

  /** One step of a group on its way over. */
  const stepCrossing = (group: Group, dt: number, clock: number | undefined): void => {
    const cross = group.cross;
    if (cross === null) return;
    const { kerb } = cross;
    const nodeId = crossings[kerb.crossing]?.nodeId ?? null;
    if (cross.stage === 'kerb') {
      const to = kerbSpot(cross, 'near');
      cross.done += group.pace * dt;
      if (cross.done >= Math.hypot(to.x - cross.from.x, to.z - cross.from.z)) {
        cross.stage = 'wait';
        cross.from = to;
        cross.done = 0;
      }
      return;
    }
    if (cross.stage === 'wait') {
      /* At lights, the walking figure; at a plain zebra, a look each way. */
      cross.look -= dt;
      const go =
        nodeId !== null && clock !== undefined
          ? secondsUntilWalk(nodeId, clock) === 0
          : cross.look <= 0;
      if (go) {
        cross.stage = 'over';
        cross.done = 0;
      }
      return;
    }
    /* On the road: finish, hurrying once the figure flashes. */
    const flashing =
      nodeId !== null && clock !== undefined && signalAt(nodeId, clock).walk !== 'walk';
    const to = kerbSpot(cross, 'far');
    cross.done += group.pace * (flashing ? X.hurry : 1) * dt;
    if (cross.done >= Math.hypot(to.x - cross.from.x, to.z - cross.from.z)) {
      group.ring = kerb.farRing;
      group.s = kerb.farS;
      group.dir = roll() < 0.5 ? 1 : -1;
      group.lane = group.dir * P.laneM + (roll() - 0.5) * 2 * P.laneJitterM;
      group.cross = null;
    }
  };

  /** The people of a group on its way over, drawn. */
  const placeCrossing = (
    group: Group,
    g: number,
    dt: number,
    vehicles: readonly CrowdVehicle[],
    cast: readonly CrowdCastSpot[],
    clock: number | undefined,
  ): void => {
    const cross = group.cross;
    if (cross === null) return;
    const { kerb } = cross;
    const waiting = cross.stage === 'wait';
    const target = kerbSpot(cross, cross.stage === 'over' ? 'far' : 'near');
    const from = waiting ? target : cross.from;
    const len = Math.hypot(target.x - from.x, target.z - from.z);
    const k = len > 0 ? Math.min(1, cross.done / len) : 1;
    const baseX = from.x + (target.x - from.x) * k;
    const baseZ = from.z + (target.z - from.z) * k;
    /* Facing the way they are going; waiting, facing the far kerb. */
    const fx = waiting ? kerb.far.x - kerb.near.x : target.x - from.x;
    const fz = waiting ? kerb.far.z - kerb.near.z : target.z - from.z;
    const flen = Math.hypot(fx, fz) || 1;
    const tx = fx / flen;
    const tz = fz / flen;
    const nodeId = crossings[kerb.crossing]?.nodeId ?? null;
    const hurry =
      cross.stage === 'over' && nodeId !== null && clock !== undefined
        ? signalAt(nodeId, clock).walk !== 'walk'
        : false;
    const ids: string[] = [];
    for (let m = 0; m < group.size; m += 1)
      ids.push(`passer:${String(g)}:${String(group.visit)}:${String(m)}`);
    const talk =
      waiting && group.size > 1 ? { id: ids[0] ?? '', members: [...ids].sort() } : undefined;
    for (let m = 0; m < group.size; m += 1) {
      const id = ids[m] ?? '';
      /* Three abreast at the kerb, and the third behind once they are over it: the footway goes by. */
      const row = waiting && group.size === 3;
      const side = group.size === 1 || m === 2 ? 0 : (m === 0 ? -0.5 : 0.5) * (row ? 2 : 1);
      const back = m === 2 && !row ? P.behindM : 0;
      const lateral = side * P.besideM;
      const person = placed(
        id,
        20_000 + g * 3 + m,
        baseX + tz * lateral - tx * back,
        baseZ - tx * lateral - tz * back,
        group.pace * (hurry ? X.hurry : 1) * dt,
        dt,
        vehicles,
        cast,
      );
      if (person === null) continue;
      const there = waiting && walked.pace === 0;
      person.speed = waiting ? walked.pace : group.pace * (hurry ? X.hurry : 1);
      person.workwear = null;
      delete person.carry;
      person.activity = there ? 'standing' : 'walking';
      person.reason = there ? 'crossing' : null;
      person.facing =
        waiting && !there
          ? walked.facing
          : Math.atan2(tx, tz) + (there && group.size > 1 ? side * 0.4 : 0);
      if (talk === undefined || !there) delete person.talk;
      else person.talk = talk;
      people.push(person);
      live.add(id);
    }
  };

  return {
    people,
    capacity: most,
    step({
      dt,
      shown = true,
      look,
      hour,
      viewer,
      vehicles,
      cast,
      weather,
      snow,
      wet = false,
      signalClock,
    }) {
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
            carry: null,
            cross: null,
          };
          renew(group, g, hour);
          if (!placeAt(group, viewer, 0, P.releaseM)) group.out = true;
          groups.push(group);
        }
      }
      /* When the card lifts, not when the street is built: a slow load walked them all away. */
      if (shown && !seen) {
        for (let host = 0; host < P.welcome.groups; host += 1) {
          const group = groups[host + (snowing ? SNOW_CREW.gritters : 0)];
          if (group !== undefined) welcome(group, viewer, host, look);
        }
      }
      seen = shown;
      people.length = 0;
      live.clear();
      groups.forEach((group, g) => {
        let ring = rings[group.ring];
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
        if (group.cross !== null) {
          stepCrossing(group, dt, signalClock);
          /* Over the road, they are on the far pavement's ring from this frame on. */
          ring = rings[group.ring] ?? ring;
        } else if (group.stopped > 0) {
          group.stopped = Math.max(0, group.stopped - dt);
        } else {
          const before = group.s;
          group.s += group.dir * group.pace * dt;
          if (!group.gritter && !raining && roll() < P.windowPerSecond * dt) {
            group.stopped =
              P.windowSeconds.min + (P.windowSeconds.max - P.windowSeconds.min) * roll();
          }
          if (!group.gritter) maybeCross(group, ring, before);
        }
        if (group.cross !== null) {
          placeCrossing(group, g, dt, vehicles, cast, signalClock);
          return;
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
          const round = roundPlayer(
            viewer,
            at.x + nx * lateral - tx * back,
            at.z + nz * lateral - tz * back,
            tx,
            tz,
          );
          const person = placed(
            id,
            20_000 + g * 3 + m,
            round.x,
            round.z,
            group.pace * dt,
            dt,
            vehicles,
            cast,
          );
          if (person === null) continue;
          const there = stopped && walked.pace === 0;
          person.speed = stopped ? walked.pace : group.pace;
          person.workwear = group.gritter ? SNOW_CREW.workwear : null;
          if (group.gritter) person.carry = 'grit';
          else if (group.carry !== null && m === 0) person.carry = group.carry;
          else delete person.carry;
          person.activity = there && group.size > 1 ? 'talking' : there ? 'standing' : 'walking';
          person.reason = there ? 'window' : null;
          if (stopped && !there) {
            person.facing = walked.facing;
          } else if (stopped) {
            /* Facing the window, a little turned towards each other when talking. */
            person.facing =
              Math.atan2(nx * inward, nz * inward) + (group.size > 1 ? side * 0.6 : 0);
          } else {
            person.facing = Math.atan2(tx, tz);
          }
          if (talk === undefined || !there) delete person.talk;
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
