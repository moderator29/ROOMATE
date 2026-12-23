/**
 * The wearer under a garment worn open: a jacket over his own top, which is
 * seen through its front. He is squeezed straight in towards his spine, never
 * across to the nearest cloth, so the print on his shirt keeps its shape; and
 * what of him the opening shows is drawn, though all of it is inside.
 */

import type { ClothGrid } from './clothGrid.ts';
import { jointAt, type ClothSurface, type SkinnedSurface } from './liftedReach.ts';

/** What an open jacket hangs in front of. */
export const TRUNK: ReadonlySet<string> = new Set([
  'Hips',
  'Spine',
  'Spine1',
  'Spine2',
  'Neck',
  'LeftShoulder',
  'RightShoulder',
  /* The tops of his thighs, as far down as the hem. */
  'LeftUpLeg',
  'RightUpLeg',
]);
const SLEEVE = /Arm$|Hand/;
/** How finely the cloth is measured round the spine, and up it. */
const SIDES = 48;
const ROW = 0.02;
/** A triangle is read at this many steps along each side: finer than a row on any of ours. */
const STEPS = 10;
/** He lies this far inside the cloth. */
const INSIDE = 0.02;
/** A row with cloth on less than this share of its sides is a dip of the hem, not the hem. */
const HEM_SHARE = 0.4;
/** Under the hem he comes back to his own width over this much, by this much for every unit down. */
const EASE = 0.16;
const EASE_OUT = 0.7;

export interface Front {
  /** Where a point of his trunk goes, or false when no cloth is round him at its height. */
  within: (x: number, y: number, z: number, to: Float32Array) => boolean;
  /** Whether a point the head moves is on the back of his neck, inside a collar: not his ruff, not his chin. */
  nape: (x: number, y: number, z: number) => boolean;
}

/** A nape is within this of the neck, to each side. */
const NAPE = 0.17;

/** The jacket as it stands round his spine: how near it comes each way at each height, its opening bridged. */
export function frontOf(body: SkinnedSurface, cloth: ClothSurface): Front | null {
  const spine = jointAt(body, 'Spine1');
  if (spine === null) return null;
  const [cx, , cz] = spine;
  const neck = jointAt(body, 'Neck') ?? spine;
  let top = -Infinity;
  const near = new Map<number, Float32Array>();
  const lead = (v: number): string => {
    let best = 0;
    for (let k = 1; k < 4; k += 1)
      if ((cloth.skinWeight[v * 4 + k] ?? 0) > (cloth.skinWeight[v * 4 + best] ?? 0)) best = k;
    return cloth.joints[cloth.skinIndex[v * 4 + best] ?? 0] ?? '';
  };
  const turn = (x: number, z: number): number =>
    ((Math.atan2(z - cz, x - cx) / (2 * Math.PI) + 1) % 1) * SIDES;
  for (let t = 0; t < cloth.index.length; t += 3) {
    const c = [0, 1, 2].map((k) => cloth.index[t + k] ?? 0);
    if (c.some((v) => SLEEVE.test(lead(v)))) continue;
    const at = (a: number, b: number, axis: number): number => {
      const one = cloth.position[(c[0] ?? 0) * 3 + axis] ?? 0;
      const two = cloth.position[(c[1] ?? 0) * 3 + axis] ?? 0;
      const three = cloth.position[(c[2] ?? 0) * 3 + axis] ?? 0;
      return one + (two - one) * a + (three - one) * b;
    };
    for (let i = 0; i <= STEPS; i += 1)
      for (let j = 0; i + j <= STEPS; j += 1) {
        const x = at(i / STEPS, j / STEPS, 0);
        const z = at(i / STEPS, j / STEPS, 2);
        const y = at(i / STEPS, j / STEPS, 1);
        const row = Math.floor(y / ROW);
        top = Math.max(top, y);
        const side = Math.floor(turn(x, z)) % SIDES;
        const known = near.get(row) ?? new Float32Array(SIDES).fill(Infinity);
        near.set(row, known);
        known[side] = Math.min(known[side] ?? Infinity, Math.hypot(x - cx, z - cz));
      }
  }
  const rows = [...near.keys()].sort((a, b) => a - b);
  let hem = Infinity;
  for (const at of rows) {
    const row = near.get(at);
    if (row === undefined) continue;
    if (hem === Infinity && row.filter((far) => far < Infinity).length < SIDES * HEM_SHARE) {
      near.delete(at);
      continue;
    }
    hem = Math.min(hem, at);
    bridge(row);
  }
  return {
    nape: (x, y, z) => y < top && z < neck[2] && Math.abs(x - neck[0]) < NAPE,
    within: (x, y, z, to) => {
      const under = Math.max(0, hem * ROW - y);
      if (under > EASE) return false;
      const row = near.get(under > 0 ? hem : Math.floor(y / ROW));
      if (row === undefined) return false;
      const at = turn(x, z) - 0.5;
      const from = (Math.floor(at) + SIDES) % SIDES;
      const share = at - Math.floor(at);
      const wide =
        (row[from] ?? 0) * (1 - share) +
        (row[(from + 1) % SIDES] ?? 0) * share -
        INSIDE +
        under * EASE_OUT;
      const far = Math.hypot(x - cx, z - cz);
      const by = far > wide && far > 0 ? Math.max(wide, 0) / far : 1;
      to[0] = cx + (x - cx) * by;
      to[1] = y;
      to[2] = cz + (z - cz) * by;
      return true;
    },
  };
}

/** Where a row has no cloth it runs from the cloth on one side of the gap to the cloth on the other. */
function bridge(row: Float32Array): void {
  const known = [...row.keys()].filter((side) => (row[side] ?? Infinity) < Infinity);
  known.forEach((from, i) => {
    const to = known[(i + 1) % known.length] ?? from;
    const gap = (to - from + SIDES) % SIDES || SIDES;
    for (let step = 1; step < gap; step += 1)
      row[(from + step) % SIDES] =
        (row[from] ?? 0) + (((row[to] ?? 0) - (row[from] ?? 0)) * step) / gap;
  });
}

/** Looked at from this far to each side as well as straight on (radians). */
const ASIDE = 0.7;
/** The furthest a jacket hangs off a chest. */
const HANGS_OFF = 0.3;
/** Where on a triangle the eye is put: its middle, its corners drawn in a little, the middles of its sides. */
const SPOTS = [
  [1 / 3, 1 / 3, 1 / 3],
  [0.9, 0.05, 0.05],
  [0.05, 0.9, 0.05],
  [0.05, 0.05, 0.9],
  [0.5, 0.5, 0],
  [0, 0.5, 0.5],
  [0.5, 0, 0.5],
] as const;

/** Whether any of a triangle can be seen from outside the cloth: looking out from it there is a gap. */
export function seenThrough(
  position: ArrayLike<number>,
  corners: readonly number[],
  grid: ClothGrid,
): boolean {
  const at = (k: number, axis: number): number => position[(corners[k] ?? 0) * 3 + axis] ?? 0;
  const u = [0, 1, 2].map((axis) => at(1, axis) - at(0, axis));
  const w = [0, 1, 2].map((axis) => at(2, axis) - at(0, axis));
  const x = (u[1] ?? 0) * (w[2] ?? 0) - (u[2] ?? 0) * (w[1] ?? 0);
  const z = (u[0] ?? 0) * (w[1] ?? 0) - (u[1] ?? 0) * (w[0] ?? 0);
  const length = Math.hypot(x, z);
  if (length === 0) return false;
  return SPOTS.some((spot) => {
    const [px = 0, py = 0, pz = 0] = [0, 1, 2].map(
      (axis) => at(0, axis) * spot[0] + at(1, axis) * spot[1] + at(2, axis) * spot[2],
    );
    return [0, ASIDE, -ASIDE].some((turned) => {
      const dx = (x * Math.cos(turned) - z * Math.sin(turned)) / length;
      const dz = (x * Math.sin(turned) + z * Math.cos(turned)) / length;
      return !grid.hits(px, py, pz, dx, 0, dz, HANGS_OFF);
    });
  });
}
