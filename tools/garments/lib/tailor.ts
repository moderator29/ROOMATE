/**
 * Two things done to cloth after it is cut and before its ends are closed:
 * a sleeve is cut off square, and the joints' pull on it is evened out.
 */

import type { ClothArrays } from './cap.ts';
import { weld } from './segment.ts';

/**
 * Cuts the cloth square at this far from the middle along X, through its
 * triangles. Leaving whole triangles in or out ended a cuff in teeth.
 */
export function cutSleeves(cloth: ClothArrays, reach: number): void {
  cut(cloth, (v) => Math.abs(cloth.position[v * 3] ?? 0) - reach);
}

/** Cuts the trouser legs off level at this height: the game builds the rest for each wearer (`liftedHem.ts`). */
export function cutLegs(cloth: ClothArrays, height: number): void {
  cut(cloth, (v) => height - (cloth.position[v * 3 + 1] ?? 0));
}

/** Cuts away everything where `over` is above nothing. */
function cut(cloth: ClothArrays, over: (v: number) => number): void {
  const made = new Map<string, number>();
  const between = (a: number, b: number): number => {
    const key = a < b ? `${String(a)},${String(b)}` : `${String(b)},${String(a)}`;
    const known = made.get(key);
    if (known !== undefined) return known;
    const share = over(a) / (over(a) - over(b));
    const at = cloth.position.length / 3;
    for (const [array, size] of [
      [cloth.position, 3],
      [cloth.normal, 3],
      [cloth.uv, 2],
    ] as const)
      for (let k = 0; k < size; k += 1) {
        const from = array[a * size + k] ?? 0;
        array.push(from + ((array[b * size + k] ?? 0) - from) * share);
      }
    /* Whatever moves the nearer end moves the cut: the two are a finger's width apart. */
    const near = share < 0.5 ? a : b;
    for (const array of [cloth.joint, cloth.weight])
      array.push(...array.slice(near * 4, near * 4 + 4));
    made.set(key, at);
    return at;
  };
  const index: number[] = [];
  for (let t = 0; t < cloth.index.length; t += 3) {
    const kept: number[] = [];
    for (let k = 0; k < 3; k += 1) {
      const a = cloth.index[t + k] ?? 0;
      const b = cloth.index[t + ((k + 1) % 3)] ?? 0;
      if (over(a) <= 0) kept.push(a);
      if (over(a) <= 0 !== over(b) <= 0) kept.push(between(a, b));
    }
    for (let k = 1; k + 1 < kept.length; k += 1)
      index.push(kept[0] ?? 0, kept[k] ?? 0, kept[k + 1] ?? 0);
  }
  cloth.index = index;
}

/**
 * Evens out how the joints share the cloth between neighbours, over the
 * joints named. The rigging tool's shares jump from corner to corner across
 * an armhole, and an arm brought down from the T folded the shoulder into
 * points.
 */
export function evenOut(
  cloth: ClothArrays,
  jointNames: readonly string[],
  over: RegExp,
  passes: number,
): void {
  const welded = weld(Float32Array.from(cloth.position));
  const joints = jointNames.length;
  const share = new Float32Array(welded.length * joints);
  const links = new Map<number, Set<number>>();
  welded.forEach((w, v) => {
    if (w !== v) return;
    links.set(v, new Set());
    for (let k = 0; k < 4; k += 1) {
      const at = v * joints + (cloth.joint[v * 4 + k] ?? 0);
      share[at] = (share[at] ?? 0) + (cloth.weight[v * 4 + k] ?? 0);
    }
  });
  for (let t = 0; t < cloth.index.length; t += 3)
    for (let k = 0; k < 3; k += 1) {
      const a = welded[cloth.index[t + k] ?? 0] ?? 0;
      const b = welded[cloth.index[t + ((k + 1) % 3)] ?? 0] ?? 0;
      links.get(a)?.add(b);
      links.get(b)?.add(a);
    }
  const named = jointNames.map((name) => over.test(name));
  for (let pass = 0; pass < passes; pass += 1) {
    const before = Float32Array.from(share);
    for (const [v, beside] of links) {
      if (beside.size === 0) continue;
      /* Only as much as the named joints move it: a cuff stays with its wrist. */
      let own = 0;
      for (let j = 0; j < joints; j += 1) if (named[j] === true) own += before[v * joints + j] ?? 0;
      const pull = 0.6 * own;
      for (let j = 0; j < joints; j += 1) {
        let sum = 0;
        for (const other of beside) sum += before[other * joints + j] ?? 0;
        share[v * joints + j] =
          (before[v * joints + j] ?? 0) * (1 - pull) + (sum / beside.size) * pull;
      }
    }
  }
  welded.forEach((w, v) => {
    const top = Array.from({ length: joints }, (_, j) => [j, share[w * joints + j] ?? 0] as const)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4);
    const total = top.reduce((sum, [, weight]) => sum + weight, 0) || 1;
    top.forEach(([j, weight], k) => {
      cloth.joint[v * 4 + k] = weight > 0 ? j : 0;
      cloth.weight[v * 4 + k] = weight / total;
    });
  });
}
