/**
 * Shoppers step round each other. Each walks a route of their own on the
 * mall's clock and knows nothing of anybody else's, so two on one lane went
 * straight through one another: a pink jacket came out through a purple cap
 * (22 December).
 *
 * Off the line, not off the route: how far aside each is depends only on
 * where everybody is now, so nobody carries anything from frame to frame and
 * everybody is back on their lane once they are past.
 */

export interface Walker {
  readonly id: string;
  x: number;
  z: number;
  readonly floorY?: number | undefined;
  readonly facing: number;
}

/** Shoulder to shoulder, how far ahead they begin to give way, and the most anybody moves over, metres;
 * and how far from the player it is worth working out. */
export const SIDESTEP = { shoulderM: 0.66, aheadM: 2, mostM: 0.45, storeyM: 1, seenM: 25 } as const;

/**
 * Moves whoever is on a route off the line of anybody they are about to meet,
 * in place. Paused at a window counts as on a route: stopping moves nobody.
 */
export function sidestep(walkers: readonly Walker[], standing: readonly Walker[]): void {
  const aside = walkers.map((walker) => asideOf(walker, walkers, standing));
  walkers.forEach((walker, i) => {
    const by = aside[i] ?? 0;
    walker.x += Math.cos(walker.facing) * by;
    walker.z -= Math.sin(walker.facing) * by;
  });
}

/** How far to his left this walker stands off his line, metres; to his right under 0. */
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
      const along = Math.abs(dx * sin + dz * cos);
      const across = dx * cos - dz * sin;
      const missing = SIDESTEP.shoulderM - Math.abs(across);
      if (missing <= 0 || along >= SIDESTEP.aheadM) continue;
      /* Side by side the whole of it, and nothing a couple of paces off. */
      const near = Math.min(1, (SIDESTEP.aheadM - along) / (SIDESTEP.aheadM - 0.5));
      const eased = near * near * (3 - 2 * near);
      /* Dead ahead, both keep right; two going one way part by name. */
      const oneWay = Math.cos(who.facing - other.facing) > 0;
      const tie = oneWay && who.id < other.id ? 1 : -1;
      const side = Math.abs(across) > 1e-3 ? Math.sign(across) : tie;
      by += side * missing * eased * (crowd === standing ? 1 : 0.5);
    }
  return Math.max(-SIDESTEP.mostM, Math.min(SIDESTEP.mostM, by));
}
