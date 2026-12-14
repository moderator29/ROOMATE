/**
 * Where the skyline's towers stand: a seeded ring around a district.
 *
 * `docs/QUALITY-BAR.md` rule 4, "no void, ever": every view must end in
 * buildings, trees or a skyline. The district streams its own blocks; past
 * its edge there was a ground plane and the clear colour. This is the city
 * beyond — low-detail towers in haze on every side, taller the further out,
 * the same on every device because it is rolled from a fixed seed.
 */

import { CITY_SKYLINE } from '@roomate/content';
import { createRng, nextRandom, type RngState } from '@roomate/sim';

export interface Bounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export interface Tower {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  /** 0 to 1: which of the haze tints it takes. */
  readonly shade: number;
}

/** How far outside the rectangle a point lies, in metres; 0 inside it. */
export function outside(bounds: Bounds, x: number, z: number): number {
  const dx = Math.max(bounds.minX - x, 0, x - bounds.maxX);
  const dz = Math.max(bounds.minZ - z, 0, z - bounds.maxZ);
  return Math.hypot(dx, dz);
}

export function skylineTowers(bounds: Bounds, seed: number = CITY_SKYLINE.seed): readonly Tower[] {
  let rng: RngState = createRng(seed);
  const roll = (): number => {
    const next = nextRandom(rng);
    rng = next.state;
    return next.value;
  };
  const towers: Tower[] = [];
  const span = CITY_SKYLINE.outer;
  /* Enough tries that the ring fills; each one costs a few multiplies. */
  for (
    let tries = 0;
    towers.length < CITY_SKYLINE.count && tries < CITY_SKYLINE.count * 20;
    tries += 1
  ) {
    const x = bounds.minX - span + roll() * (bounds.maxX - bounds.minX + span * 2);
    const z = bounds.minZ - span + roll() * (bounds.maxZ - bounds.minZ + span * 2);
    const away = outside(bounds, x, z);
    if (away < CITY_SKYLINE.inner || away > CITY_SKYLINE.outer) continue;
    const reach = (away - CITY_SKYLINE.inner) / (CITY_SKYLINE.outer - CITY_SKYLINE.inner);
    const width = CITY_SKYLINE.minWidth + roll() * (CITY_SKYLINE.maxWidth - CITY_SKYLINE.minWidth);
    towers.push({
      x,
      z,
      width,
      depth: width * (0.7 + roll() * 0.6),
      height:
        CITY_SKYLINE.minHeight +
        (CITY_SKYLINE.maxHeight - CITY_SKYLINE.minHeight) *
          (0.25 + 0.75 * reach) *
          (0.45 + roll() * 0.55),
      shade: roll(),
    });
  }
  return towers;
}
