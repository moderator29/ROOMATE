/**
 * Room between people, and somewhere of their own to look.
 *
 * Every mind and every routine stop is planned on its own, so two people
 * bound for the same stall stood in the same spot and a stop full of
 * routines came out as one body twenty deep. This is the last pass before
 * the snapshot goes to the renderer: people are pushed apart to
 * `CROWD.spacing.minGapMetres`, people standing close together turn in to
 * face their knot, and anyone standing on their own looks their own way.
 *
 * Two distances, both in `CROWD.spacing`: `minGapMetres` between two
 * people standing still, and `passingGapMetres` when one of them is walking
 * past or keeps a fixed post (a keeper, somebody seated). A pavement is two
 * and a half metres wide, so a metre and a half between every walker would
 * push the evening's walkers into the road.
 *
 * Every "who is near me" goes through a uniform grid (`grid.ts`): this file
 * used to ask it of every pair, twelve times a tick, and on Market Row at
 * six in the evening that was 25 ms of a 33 ms frame.
 *
 * Deterministic: no dice, only the order of the list and each id's own
 * hash, so a replay draws the same street.
 */

import { CROWD } from '@roomate/content';
import { outOfBlocks, type CrowdBlock, type CrowdWay } from './ground.js';
import { shortOfWalls } from './pavement.js';
import { buildGrid, forEachNear } from './grid.js';
import type { CrowdPerson } from './crowd.js';

/** An id's own 32-bit hash. Not dice: the same id, the same answer. */
function hashOf(id: string): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** A hash as a stable number in [-0.5, 0.5). */
function unit(hash: number): number {
  return (hash >>> 0) / 4294967296 - 0.5;
}

/** Two ids' hashes folded into one for the pair, so a pair's own angle needs no string. */
function pairHash(a: number, b: number): number {
  return Math.imul(a ^ Math.imul(b, 2654435761), 16777619) >>> 0;
}

/** Whether a person keeps the spot they were given: a keeper behind a counter, someone seated. */
function isFixed(person: CrowdPerson): boolean {
  return person.id.startsWith('keeper-') || person.activity === 'sitting';
}

/**
 * How firmly this person holds their line when somebody walks into them.
 *
 * People do not share a shove equally. Somebody standing still is standing
 * there for a reason — looking in a window, waiting at a kerb — and does
 * not shuffle out of the way; between two walkers the one getting on with
 * it keeps their line and the slower one steps round. A queue holds too,
 * because a queue that gives way is not a queue.
 */
function holdOf(person: CrowdPerson): number {
  if (person.speed < CROWD.spacing.stillSpeedMps || person.activity === 'queuing') {
    return Number.POSITIVE_INFINITY;
  }
  return person.speed;
}

function standingStill(person: CrowdPerson): boolean {
  return (
    person.speed < CROWD.spacing.stillSpeedMps &&
    person.activity !== 'sitting' &&
    person.activity !== 'queuing'
  );
}

/** Walking, as far as a gap goes: moving at more than a shuffle and not in a queue. */
function moving(person: CrowdPerson): boolean {
  return person.speed >= CROWD.spacing.stillSpeedMps && person.activity !== 'queuing';
}

/** One person as the separation sees them, worked out once per call rather than once per pair. */
interface Body {
  x: number;
  z: number;
  /** Where they would be with nobody near: no push takes them from there through a wall. */
  readonly plan: { readonly x: number; readonly z: number };
  readonly fixed: boolean;
  readonly hold: number;
  /**
   * Keeps only the passing gap: walking past, in a queue, or at a post
   * they cannot leave. Two people who are both `loose` false keep the full gap.
   */
  readonly loose: boolean;
  readonly hash: number;
}

function bodiesOf(
  people: readonly CrowdPerson[],
  planned: readonly CrowdPerson[] = people,
): Body[] {
  return people.map((person, i) => {
    const fixed = isFixed(person);
    return {
      x: person.x,
      z: person.z,
      plan: planned[i] ?? person,
      fixed,
      hold: holdOf(person),
      /* A queue is a formation already spaced by `CROWD.queue`; pushed to the full gap it buckles into a knot. */
      loose: fixed || moving(person) || person.activity === 'queuing',
      hash: hashOf(person.id),
    };
  });
}

/**
 * One round of pushing everybody too close apart. Returns whether anybody was.
 *
 * The room two people keep, centre to centre: two people standing still keep
 * `minGapMetres`; anybody walking past, or at a post they cannot leave,
 * keeps `passingGapMetres`. A walker steps round, and a customer at a
 * counter stands at the counter rather than a metre and a half back from
 * the keeper behind it.
 *
 * `skew` turns each push a little off the line between the pair, by a
 * pair-own angle: a row pushed straight apart stays a row and a queue only
 * ever lengthens; turned, it spreads into a loose group. The final word
 * (`keepApart`) pushes straight, because it is the shortest way out.
 *
 * Somebody gives way, rather than both shuffling. A fixed person never
 * moves; otherwise whoever holds their line less takes the whole step
 * aside, and two people with equal claim share it — the only case where
 * both of them move.
 *
 * `active`, when given, is who moved in the round before. A pair neither of
 * whom moved is exactly as far apart as it was when the last round passed
 * it, so only pairs with somebody active in them are asked again: on a
 * busy street the later rounds look at a handful of people, not all of
 * them. Whoever this round moves is marked in `moved`.
 *
 * `even` shares every push between the two, whoever holds their line: the
 * last resort, for a walker pinned between a stall and somebody standing,
 * who can give way no further on their own.
 */
function separate(
  bodies: Body[],
  skew: boolean,
  active: readonly boolean[] | null,
  moved: boolean[],
  even = false,
): boolean {
  const { minGapMetres, passingGapMetres, partSkewRadians, settledMetres } = CROWD.spacing;
  const grid = buildGrid(bodies, minGapMetres);
  let touched = false;
  for (let i = 0; i < bodies.length; i += 1) {
    const a = bodies[i];
    if (a === undefined || (active !== null && active[i] !== true)) continue;
    forEachNear(grid, a.x, a.z, (j) => {
      /* Each pair once: two active people meet from the lower index, anybody else from the active one. */
      if (j === i || (j < i && (active === null || active[j] === true))) return;
      const b = bodies[j];
      if (b === undefined || (a.fixed && b.fixed)) return;
      let dx = b.x - a.x;
      let dz = b.z - a.z;
      const d2 = dx * dx + dz * dz;
      const gap = a.loose || b.loose ? passingGapMetres : minGapMetres;
      const enough = gap - settledMetres;
      if (d2 >= enough * enough) return;
      touched = true;
      const d = Math.sqrt(d2);
      if (d < 1e-4) {
        /* Dead on top of one another: part along a direction of their own. */
        const turn = unit(b.hash) * Math.PI * 2;
        dx = Math.sin(turn);
        dz = Math.cos(turn);
      } else if (skew) {
        const angle = unit(pairHash(a.hash, b.hash)) * partSkewRadians;
        const ux = dx / d;
        const uz = dz / d;
        dx = ux * Math.cos(angle) - uz * Math.sin(angle);
        dz = ux * Math.sin(angle) + uz * Math.cos(angle);
      } else {
        dx /= d;
        dz /= d;
      }
      const push = gap - d;
      const shareA = a.fixed
        ? 0
        : b.fixed
          ? 1
          : even || a.hold === b.hold
            ? 0.5
            : a.hold < b.hold
              ? 1
              : 0;
      const shareB = 1 - shareA;
      a.x -= dx * push * shareA;
      a.z -= dz * push * shareA;
      b.x += dx * push * shareB;
      b.z += dz * push * shareB;
      if (shareA > 0) moved[i] = true;
      if (shareB > 0) moved[j] = true;
    });
  }
  return touched;
}

/** What nobody may be pushed into: the stalls and counters, and the buildings the pavements go round. */
interface Solid {
  readonly blocks: readonly CrowdBlock[] | undefined;
  readonly ways: readonly CrowdWay[];
}

/** Steps anybody a push has moved back out of the stalls and the walls. Nobody else can have walked into one. */
function clearBlocks(
  bodies: Body[],
  moved: boolean[] | null,
  { blocks, ways }: Solid,
  staffedOnly = false,
): void {
  bodies.forEach((body, i) => {
    if ((moved !== null && !moved[i]) || body.fixed) return;
    const clear = shortOfWalls(ways, body.plan, outOfBlocks(blocks, body.x, body.z, staffedOnly));
    body.x = clear.x;
    body.z = clear.z;
  });
}

/**
 * Rounds of separating and clearing the stalls, until nobody is too close
 * or the rounds run out. A quiet street pays for one.
 */
function settle(bodies: Body[], solid: Solid, skew: boolean, passes: number): void {
  let active: boolean[] | null = null;
  for (let pass = 0; pass < passes; pass += 1) {
    const moved = bodies.map(() => false);
    const touched = separate(bodies, skew, active, moved);
    clearBlocks(bodies, moved, solid);
    if (!touched) break;
    active = moved;
  }
}

export function spaceOut(
  people: readonly CrowdPerson[],
  blocks: readonly CrowdBlock[] | undefined,
  ways: readonly CrowdWay[] = [],
): CrowdPerson[] {
  const { preferencePasses, knotMetres, idleTurnRadians } = CROWD.spacing;
  const bodies = bodiesOf(people);
  settle(bodies, { blocks, ways }, true, preferencePasses);

  /* Knots and loners: who is standing about, and which way they look. */
  const knot2 = knotMetres * knotMetres;
  const idle = people.map(standingStill);
  const knots = buildGrid(
    bodies.map((body, i) => (idle[i] === true ? body : { x: Number.NaN, z: Number.NaN })),
    knotMetres,
  );
  return people.map((person, i) => {
    const body = bodies[i];
    if (body === undefined) return person;
    let facing = person.facing;
    if (idle[i] === true && !body.fixed) {
      let cx = 0;
      let cz = 0;
      let count = 0;
      forEachNear(knots, body.x, body.z, (j) => {
        const there = bodies[j];
        if (j === i || there === undefined) return;
        const dx = there.x - body.x;
        const dz = there.z - body.z;
        if (dx * dx + dz * dz > knot2) return;
        cx += there.x;
        cz += there.z;
        count += 1;
      });
      facing =
        count > 0
          ? Math.atan2(cx / count - body.x, cz / count - body.z)
          : person.facing + unit(body.hash) * 2 * idleTurnRadians;
    }
    return { ...person, x: body.x, z: body.z, facing };
  });
}

export interface SpreadOffset {
  readonly x: number;
  readonly z: number;
}

/**
 * Moves each person from last step's offset towards this step's, no faster
 * than `CROWD.spacing.easeMetresPerSecond`. The separation above is worked
 * out fresh each step, so a newcomer would otherwise shove a neighbour half
 * a metre in one frame; eased, the crowd makes room the way people do.
 */
export function easeSpread(
  planned: readonly CrowdPerson[],
  spaced: readonly CrowdPerson[],
  previous: Readonly<Record<string, SpreadOffset>>,
  dtSeconds: number,
  blocks?: readonly CrowdBlock[],
  ways: readonly CrowdWay[] = [],
): { people: CrowdPerson[]; spread: Record<string, SpreadOffset> } {
  const most = CROWD.spacing.easeMetresPerSecond * Math.max(0, dtSeconds);
  const spread: Record<string, SpreadOffset> = {};
  const people = spaced.map((person, i) => {
    const plan = planned[i];
    if (plan === undefined) return person;
    const was = previous[person.id] ?? { x: 0, z: 0 };
    let dx = person.x - plan.x - was.x;
    let dz = person.z - plan.z - was.z;
    const step = Math.hypot(dx, dz);
    if (step > most && step > 0) {
      dx *= most / step;
      dz *= most / step;
    }
    const offset = { x: was.x + dx, z: was.z + dz };
    if (offset.x !== 0 || offset.z !== 0) spread[person.id] = offset;
    return { ...person, x: plan.x + offset.x, z: plan.z + offset.z };
  });
  return keepApart(people, planned, spread, { blocks, ways });
}

/**
 * The last word: room that is kept, not merely preferred.
 *
 * Everything above is a preference opened gently. This is applied at once
 * however fast anybody is walking, because the gentle version has a hole
 * in it: nine tenths of a metre a second is a centimetre and a half of
 * separation per frame, and two people walking towards each other close
 * four times faster than that. Measured over the district at one in the
 * afternoon, the closest pair on the street was **zero metres apart**; and
 * with only a body's width (0.52 m, retired 14 December) kept here, Market
 * Row at six in the evening still put two people 0.25 m apart and two
 * standing people half a metre apart, which is the founder's "jam-packed".
 *
 * So the floor is the same pair gap as the preference (`gapBetween`): the
 * full gap between two people standing still, the passing gap past a
 * walker. Give way applies here too, so what a player sees at a narrow
 * point is one person stepping round another rather than two bodies
 * merging and parting. The push is folded back into the stored offset, so
 * the next frame starts from where this one ended rather than fighting it.
 */
function keepApart(
  people: readonly CrowdPerson[],
  planned: readonly CrowdPerson[],
  spread: Record<string, SpreadOffset>,
  solid: Solid,
): { people: CrowdPerson[]; spread: Record<string, SpreadOffset> } {
  const bodies = bodiesOf(people, planned);
  settle(bodies, solid, false, CROWD.spacing.passes);
  /*
   * Separation has the last word over the stalls, not the other way round.
   * Clearing a block afterwards can put two people back on the same metre
   * of a counter's face, and a body ten centimetres inside a stall is a
   * smaller lie than two heads in the same place. A few rounds, because a
   * push in a knot of three can close another gap; each stops the moment
   * nobody is too close.
   *
   * The staff side of a shop counter is the exception: nobody may be left
   * there, so those are cleared between the rounds and the gap is found
   * along the front.
   */
  clearBlocks(bodies, null, solid, true);
  let active: boolean[] | null = null;
  for (let pass = 0; pass < CROWD.spacing.settlePasses; pass += 1) {
    const moved = bodies.map(() => false);
    if (!separate(bodies, false, active, moved, true)) break;
    clearBlocks(bodies, moved, solid, true);
    active = moved;
  }
  const out = people.map((person, i) => {
    const body = bodies[i];
    const plan = planned[i];
    if (body === undefined || plan === undefined) return person;
    if (body.x === person.x && body.z === person.z) return person;
    spread[person.id] = { x: body.x - plan.x, z: body.z - plan.z };
    return { ...person, x: body.x, z: body.z };
  });
  return { people: out, spread };
}
