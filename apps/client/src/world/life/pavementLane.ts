/**
 * How wide a way is left along a pavement: every metre of every kerb, from
 * the kerb to the first wall, with whoever stands there and whatever is put
 * down there taken out. The walkers are left in: the lane is theirs.
 */

import { RACCOON_WIDTH_M } from '@roomate/content';
import type { CrowdBlock, CrowdPerson } from '@roomate/sim';
import type { DistrictLayout } from '@roomate/world';
import { sampleAt, cumulative } from '../road/geometry2d.ts';
import type { RoadLayout } from '../road/layout.ts';

export interface Slice {
  readonly x: number;
  readonly z: number;
  /** Unit vector from the kerb towards the buildings. */
  readonly in: { readonly x: number; readonly z: number };
  /** Kerb to wall. */
  readonly deep: number;
}

export interface Thing {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
}

const STEP_M = 1;
const FINE_M = 0.05;
/** Past this a wall is another street's. */
const MOST_M = 5;

type Building = DistrictLayout['buildings'][number];

function solidAt(buildings: readonly Building[], x: number, z: number): boolean {
  return buildings.some((b) => Math.abs(x - b.x) < b.width / 2 && Math.abs(z - b.z) < b.depth / 2);
}

/** Every metre of every pavement with a wall behind it. */
export function pavementSlices(layout: DistrictLayout, roads: RoadLayout): readonly Slice[] {
  const out: Slice[] = [];
  for (const run of roads.kerbs) {
    if (run.island || run.centre !== null) continue;
    const cum = cumulative(run.points);
    const length = run.s[run.s.length - 1] ?? 0;
    const toWall = run.outward[0] ?? { x: 0, z: 1 };
    for (let s = STEP_M / 2; s < length; s += STEP_M) {
      const { at } = sampleAt(run.points, cum, s);
      /* Only the walls it could reach: a district has a hundred, and it looks a hundred times. */
      const near = layout.buildings.filter(
        (b) =>
          Math.abs(at.x - b.x) < b.width / 2 + MOST_M &&
          Math.abs(at.z - b.z) < b.depth / 2 + MOST_M,
      );
      let deep = 0;
      while (deep < MOST_M && !solidAt(near, at.x + toWall.x * deep, at.z + toWall.z * deep))
        deep += FINE_M;
      if (deep < MOST_M) out.push({ x: at.x, z: at.z, in: toWall, deep });
    }
  }
  return out;
}

const inBlock = (b: CrowdBlock, x: number, z: number): boolean => {
  const dx = x - b.x;
  const dz = z - b.z;
  const along = dx * Math.cos(b.facing) - dz * Math.sin(b.facing);
  const through = dx * Math.sin(b.facing) + dz * Math.cos(b.facing);
  return Math.abs(along) < b.halfAlong && Math.abs(through) < b.halfThrough;
};

/** The widest way through a slice, metres. */
export function clearWidth(
  slice: Slice,
  people: readonly CrowdPerson[],
  things: readonly Thing[],
  blocks: readonly CrowdBlock[],
): number {
  const near = [
    ...people
      .filter((p) => p.speed === 0)
      .map(({ x, z }) => ({ x, z, radius: RACCOON_WIDTH_M / 2 })),
    ...things,
  ].filter(({ x, z }) => Math.hypot(x - slice.x, z - slice.z) < MOST_M + 1);
  /* Of a whole street's planters and tables only the few by this kerb can be in the way. */
  const inTheWay = blocks.filter(
    (b) =>
      Math.hypot(b.x - slice.x, b.z - slice.z) <
      slice.deep + Math.hypot(b.halfAlong, b.halfThrough),
  );
  let widest = 0;
  let run = 0;
  for (let a = 0; a < slice.deep; a += FINE_M) {
    const x = slice.x + slice.in.x * a;
    const z = slice.z + slice.in.z * a;
    const shut =
      near.some((t) => Math.hypot(t.x - x, t.z - z) < t.radius) ||
      inTheWay.some((b) => inBlock(b, x, z));
    run = shut ? 0 : run + FINE_M;
    widest = Math.max(widest, run);
  }
  return widest;
}
