/**
 * Nobody walks through the camera. Whoever comes past it eases out to one
 * side a few steps before, on the side they are already on, and back in after,
 * the way they go round the player (`roundPlayer`): a body a hand's breadth
 * from the lens was a dark shape cut off at the corner of the picture.
 *
 * Only those walking. Somebody standing would slide as the camera moved.
 */

import { LENS_BERTH } from '@roomate/content';
import type { CrowdPerson } from '@roomate/sim';

interface Ground {
  readonly x: number;
  readonly z: number;
}

const smooth = (t: number): number => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/** Where somebody walking is drawn, `ahead` and `aside` of the lens in metres. */
export function asideOfLens(ahead: number, aside: number): number {
  const { besideM, fromM, fullM, behindM } = LENS_BERTH;
  if (ahead >= fromM || ahead <= -behindM || Math.abs(aside) >= besideM) return aside;
  const ease =
    ahead > fullM
      ? smooth((fromM - ahead) / (fromM - fullM))
      : smooth((ahead + behindM) / (fullM + behindM - LENS_BERTH.holdM));
  const out = aside < 0 ? -besideM : besideM;
  return aside + (out - aside) * ease;
}

/** Moves the walkers beside the lens, in place; the people themselves are left as they were. */
export function roundLens(people: CrowdPerson[], lens: Ground, look: Ground): void {
  const flat = Math.hypot(look.x, look.z);
  if (flat < 0.2) return;
  const dx = look.x / flat;
  const dz = look.z / flat;
  people.forEach((person, i) => {
    if (person.speed <= 0) return;
    const x = person.x - lens.x;
    const z = person.z - lens.z;
    const ahead = x * dx + z * dz;
    const aside = x * dz - z * dx;
    const to = asideOfLens(ahead, aside);
    if (to === aside) return;
    people[i] = { ...person, x: person.x + (to - aside) * dz, z: person.z - (to - aside) * dx };
  });
}
