/**
 * People step aside: round the camera, which never gives way, and round each
 * other, where two walkers give half each.
 *
 * One rule for both (`stepAside`): nothing until they are close, all the way
 * out by the time they are beside it, held while they pass, and eased back in
 * after, on whichever side of it they already were.
 */

import { LENS_BERTH, SIDESTEP } from '@roomate/content';
import type { CrowdPerson } from '@roomate/sim';

interface Ground {
  readonly x: number;
  readonly z: number;
}

/** Metres: how far aside, from how far before, all the way out by, held for, and back in by. */
export interface Berth {
  readonly besideM: number;
  readonly fromM: number;
  readonly fullM: number;
  readonly holdM: number;
  readonly behindM: number;
}

const smooth = (t: number): number => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/**
 * How far to one side of something somebody goes who would pass it `aside`
 * metres off, when it is `ahead` metres in front of them (behind them under
 * nought). `side` is the one they go round on, where that is settled.
 */
export function stepAside(
  ahead: number,
  aside: number,
  { besideM, fromM, fullM, holdM, behindM }: Berth,
  side: 1 | -1 = aside < 0 ? -1 : 1,
): number {
  if (ahead >= fromM || ahead <= -behindM || aside * side >= besideM) return aside;
  const ease =
    ahead > fullM
      ? smooth((fromM - ahead) / (fromM - fullM))
      : smooth((ahead + behindM) / (fullM + behindM - holdM));
  return aside + (side * besideM - aside) * ease;
}

interface Going {
  readonly side: 1 | -1;
  /** How far off their own line they are now, metres. */
  x: number;
  z: number;
  /** Seen this frame. */
  here: boolean;
}

/** Seated, or behind a counter: they have nowhere to step to. */
const staysPut = (person: CrowdPerson): boolean =>
  person.activity === 'sitting' || person.id.startsWith('keeper-');

export interface RoundLens {
  /** Moves whoever is passing the camera, in place in `people`; the people themselves are left as they were. */
  step(people: CrowdPerson[], lens: Ground, look: Ground, dt: number): void;
}

/**
 * Round the camera: a body a hand's breadth from the lens was a dark shape cut
 * off at the corner of the picture. Whoever starts round it keeps their side
 * until they are past, however the camera turns, and is moved no faster than a
 * step, so stopping beside it or turning it moves nobody at once. Somebody who
 * stands there already walks out of the way like anybody else: a passer-by
 * waiting at a kerb filled a quarter of the phone when he arrived beside them.
 * If the camera has only just come there they are over before the first
 * picture. A keeper stays behind the counter.
 */
export function createRoundLens(): RoundLens {
  const going = new Map<string, Going>();
  let seen: ReadonlySet<string> = new Set();
  let was: Ground | null = null;
  return {
    step(people, lens, look, dt) {
      const cut = was === null || Math.hypot(lens.x - was.x, lens.z - was.z) > LENS_BERTH.cutM;
      was = { x: lens.x, z: lens.z };
      const flat = Math.hypot(look.x, look.z);
      for (const one of going.values()) one.here = false;
      const dx = flat < 0.2 ? 0 : look.x / flat;
      const dz = flat < 0.2 ? 0 : look.z / flat;
      const most = LENS_BERTH.stepMps * dt;
      people.forEach((person, i) => {
        const x = person.x - lens.x;
        const z = person.z - lens.z;
        const ahead = x * dx + z * dz;
        const aside = x * dz - z * dx;
        let one = going.get(person.id);
        const near = flat >= 0.2 && ahead < LENS_BERTH.fromM && ahead > -LENS_BERTH.behindM;
        if (one === undefined) {
          if (!near || Math.abs(aside) >= LENS_BERTH.besideM) return;
          if (person.speed <= 0 && (ahead > LENS_BERTH.standM || staysPut(person))) return;
          one = { side: aside < 0 ? -1 : 1, x: 0, z: 0, here: true };
          going.set(person.id, one);
        }
        one.here = true;
        const by = near ? stepAside(ahead, aside, LENS_BERTH, one.side) - aside : 0;
        const toX = by * dz - one.x;
        const toZ = -by * dx - one.z;
        const far = Math.hypot(toX, toZ);
        const share = far > most && !cut && seen.has(person.id) ? most / far : 1;
        one.x += toX * share;
        one.z += toZ * share;
        if (!near && far <= most) {
          going.delete(person.id);
          return;
        }
        if (one.x === 0 && one.z === 0) return;
        const [atX, atZ] = [person.x + one.x, person.z + one.z];
        people[i] =
          share < 1 && person.speed <= 0
            ? {
                ...person,
                x: atX,
                z: atZ,
                speed: LENS_BERTH.stepMps,
                activity: 'walking',
                facing: Math.atan2(toX, toZ),
              }
            : { ...person, x: atX, z: atZ };
      });
      seen = new Set(people.map(({ id }) => id));
      for (const [id, one] of going) if (!one.here) going.delete(id);
    },
  };
}

export interface Walker {
  readonly id: string;
  x: number;
  z: number;
  readonly floorY?: number | undefined;
  readonly facing: number;
}

/** Side by side the whole of it, and nothing a couple of paces off, before or after. */
const SHOULDER: Berth = {
  besideM: SIDESTEP.shoulderM,
  fromM: SIDESTEP.aheadM,
  fullM: SIDESTEP.fullM,
  holdM: SIDESTEP.fullM * 2,
  behindM: SIDESTEP.aheadM,
};

/**
 * Round each other: moves whoever is on a route off the line of anybody they
 * are about to meet, in place. Off the line, not off the route: how far aside
 * each is depends only on where everybody is now, so nobody carries anything
 * from frame to frame. Paused at a window counts as on a route: stopping moves
 * nobody. Whoever is only `standing` is gone right round and never moved.
 */
export function roundEachOther(walkers: readonly Walker[], standing: readonly Walker[]): void {
  const aside = walkers.map((walker) => asideOf(walker, walkers, standing));
  walkers.forEach((walker, i) => {
    const by = aside[i] ?? 0;
    walker.x += Math.cos(walker.facing) * by;
    walker.z -= Math.sin(walker.facing) * by;
  });
}

/** How far to his left this walker stands off his line, metres; to his right under nought. */
function asideOf(who: Walker, walkers: readonly Walker[], standing: readonly Walker[]): number {
  const sin = Math.sin(who.facing);
  const cos = Math.cos(who.facing);
  let by = 0;
  for (const crowd of [walkers, standing])
    for (const other of crowd) {
      if (other === who) continue;
      const dx = who.x - other.x;
      const dz = who.z - other.z;
      if (Math.abs(dx) > SIDESTEP.aheadM || Math.abs(dz) > SIDESTEP.aheadM) continue;
      if (Math.abs((who.floorY ?? 0) - (other.floorY ?? 0)) > SIDESTEP.storeyM) continue;
      const across = dx * cos - dz * sin;
      /* Dead ahead, both keep right; two going one way part by name. */
      const oneWay = Math.cos(who.facing - other.facing) > 0;
      const tie = oneWay && who.id < other.id ? 1 : -1;
      const side = Math.abs(across) > 1e-3 ? (across < 0 ? -1 : 1) : tie;
      const to = stepAside(-(dx * sin + dz * cos), across, SHOULDER, side);
      by += (to - across) * (crowd === standing ? 1 : 0.5);
    }
  return Math.max(-SIDESTEP.mostM, Math.min(SIDESTEP.mostM, by));
}
