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
 * Deterministic: no dice, only the order of the list and each id's own
 * hash, so a replay draws the same street.
 */

import { CROWD } from '@roomate/content';
import { outOfBlocks, type CrowdBlock } from './ground.js';
import type { CrowdPerson } from './crowd.js';

/** A stable number in [-0.5, 0.5) from an id. Not dice: the same id, the same answer. */
function wobble(id: string): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i += 1) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) / 4294967296 - 0.5;
}

interface Spot {
  x: number;
  z: number;
  facing: number;
  readonly fixed: boolean;
}

/** Whether a person keeps the spot they were given: a keeper behind a counter, someone seated. */
function isFixed(person: CrowdPerson): boolean {
  return person.id.startsWith('keeper-') || person.activity === 'sitting';
}

function standingStill(person: CrowdPerson): boolean {
  return (
    person.speed < CROWD.spacing.stillSpeedMps &&
    person.activity !== 'sitting' &&
    person.activity !== 'queuing'
  );
}

export function spaceOut(
  people: readonly CrowdPerson[],
  blocks: readonly CrowdBlock[] | undefined,
): CrowdPerson[] {
  const { minGapMetres, passes, knotMetres, idleTurnRadians } = CROWD.spacing;
  const spots: Spot[] = people.map((p) => ({
    x: p.x,
    z: p.z,
    facing: p.facing,
    fixed: isFixed(p),
  }));
  const gap2 = minGapMetres * minGapMetres;

  for (let pass = 0; pass < passes; pass += 1) {
    for (let i = 0; i < spots.length; i += 1) {
      const a = spots[i];
      if (a === undefined) continue;
      for (let j = i + 1; j < spots.length; j += 1) {
        const b = spots[j];
        if (b === undefined) continue;
        let dx = b.x - a.x;
        let dz = b.z - a.z;
        const d2 = dx * dx + dz * dz;
        if (d2 >= gap2) continue;
        const d = Math.sqrt(d2);
        if (d < 1e-4) {
          /* Exactly on top of each other: part them along a direction of their own. */
          const turn = wobble(people[j]?.id ?? '') * Math.PI * 2;
          dx = Math.sin(turn);
          dz = Math.cos(turn);
        } else {
          /*
           * Turned a little off the line between them, by a pair-own
           * angle: a row pushed straight apart stays a row, and a queue
           * only ever lengthens. Turned, it spreads into a loose group.
           */
          const skew =
            wobble(`${people[i]?.id ?? ''}|${people[j]?.id ?? ''}`) * CROWD.spacing.partSkewRadians;
          const ux = dx / d;
          const uz = dz / d;
          dx = ux * Math.cos(skew) - uz * Math.sin(skew);
          dz = ux * Math.sin(skew) + uz * Math.cos(skew);
        }
        const push = minGapMetres - d;
        /* A fixed person does not move; the other takes the whole push. */
        if (a.fixed && b.fixed) continue;
        const shareA = a.fixed ? 0 : b.fixed ? 1 : 0.5;
        const shareB = 1 - shareA;
        a.x -= dx * push * shareA;
        a.z -= dz * push * shareA;
        b.x += dx * push * shareB;
        b.z += dz * push * shareB;
      }
    }
    for (const spot of spots) {
      if (spot.fixed) continue;
      const clear = outOfBlocks(blocks, spot.x, spot.z);
      spot.x = clear.x;
      spot.z = clear.z;
    }
  }

  /* Knots and loners: who is standing about, and which way they look. */
  const knot2 = knotMetres * knotMetres;
  people.forEach((person, i) => {
    const spot = spots[i];
    if (spot === undefined || !standingStill(person) || spot.fixed) return;
    let cx = 0;
    let cz = 0;
    let count = 0;
    people.forEach((other, j) => {
      const there = spots[j];
      if (j === i || there === undefined || !standingStill(other)) return;
      const dx = there.x - spot.x;
      const dz = there.z - spot.z;
      if (dx * dx + dz * dz > knot2) return;
      cx += there.x;
      cz += there.z;
      count += 1;
    });
    if (count > 0) {
      spot.facing = Math.atan2(cx / count - spot.x, cz / count - spot.z);
    } else {
      spot.facing = person.facing + wobble(person.id) * 2 * idleTurnRadians;
    }
  });

  return people.map((person, i) => {
    const spot = spots[i];
    if (spot === undefined) return person;
    return { ...person, x: spot.x, z: spot.z, facing: spot.facing };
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
  return { people, spread };
}
