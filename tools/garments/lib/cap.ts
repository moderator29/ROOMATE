/**
 * Closing a garment's hems and cuffs.
 *
 * Cloth lifted off a raccoon is open where it met the rest of him: a trouser
 * leg ended in his shoe, a sleeve at his paw. On a barefoot wearer that open
 * end is a ragged ring with daylight up it. Each open loop on the named
 * joints is closed with a fan of dark triangles from its own edge to its
 * middle, the shadow inside a trouser leg, so the hem is a clean line and a
 * foot comes out of something.
 *
 * Every corner of a cap is given the same dark place on the colour map. That
 * is also how the game knows a cap from cloth (`withoutCaps` in
 * `apps/client/src/scene/liftedFit.ts`).
 */

import { weld } from './segment.ts';

export interface ClothArrays {
  position: number[];
  normal: number[];
  uv: number[];
  joint: number[];
  weight: number[];
  index: number[];
}

/** How far inside a hem or a cuff its dark end stands: far enough in to read as the inside of a sleeve. */
const RECESS = 0.035;
/** A back collar is this much lower at its sides than in the middle. */
const COLLAR_FALL = 0.022;

/**
 * A back collar the fur hung over stops in a notch where nobody saw it. On
 * another raccoon the notch is seen, so its edge is brought up level: every
 * open-edge corner inside the box is raised to its top in the middle, and to a
 * little under it at the box's sides.
 */
export function levelEdge(
  cloth: ClothArrays,
  box: { readonly from: readonly number[]; readonly to: readonly number[] },
): number {
  const welded = weld(Float32Array.from(cloth.position));
  const uses = new Map<string, number>();
  const edge = (t: number, e: number): [number, number] => {
    const a = welded[cloth.index[t + e] ?? 0] ?? 0;
    const b = welded[cloth.index[t + ((e + 1) % 3)] ?? 0] ?? 0;
    return a < b ? [a, b] : [b, a];
  };
  for (let t = 0; t < cloth.index.length; t += 3)
    for (let e = 0; e < 3; e += 1) {
      const key = edge(t, e).join();
      uses.set(key, (uses.get(key) ?? 0) + 1);
    }
  const open = new Set<number>();
  for (const [key, count] of uses)
    if (count === 1) for (const v of key.split(',')) open.add(Number(v));
  let raised = 0;
  welded.forEach((w, v) => {
    if (!open.has(w)) return;
    const inside = [0, 1, 2].every((axis) => {
      const at = cloth.position[v * 3 + axis] ?? 0;
      return at >= (box.from[axis] ?? 0) && at <= (box.to[axis] ?? 0);
    });
    if (!inside) return;
    const aside = Math.abs(cloth.position[v * 3] ?? 0) / Math.max(Math.abs(box.to[0] ?? 1), 1e-6);
    const to = (box.to[1] ?? 0) - aside * aside * COLLAR_FALL;
    cloth.position[v * 3 + 1] = Math.max(cloth.position[v * 3 + 1] ?? 0, to);
    raised += 1;
  });
  return raised;
}

/** Sides of the dark floor under a collar. */
const PLUG_SIDES = 20;
/** Cloth this near its height is what the floor reaches out to. */
const PLUG_BAND = 0.04;

/**
 * A dark floor inside a collar, under the throat: looking down past a chin,
 * the inside of a shirt and not the ground. A collar's edge is no clean loop
 * (lapels, a shirt, a tie), so it is a disc of its own, out to the cloth all
 * round. Moved by the chest, and marked as a cap like the rest.
 */
export function plugCollar(
  cloth: ClothArrays,
  chest: number,
  neck: readonly number[],
  height: number,
  darkUv: readonly [number, number],
): void {
  const reach = new Array<number>(PLUG_SIDES).fill(Infinity);
  for (let v = 0; v < cloth.position.length / 3; v += 1) {
    if (Math.abs((cloth.position[v * 3 + 1] ?? 0) - height) > PLUG_BAND) continue;
    const x = (cloth.position[v * 3] ?? 0) - (neck[0] ?? 0);
    const z = (cloth.position[v * 3 + 2] ?? 0) - (neck[2] ?? 0);
    const side = Math.floor(((Math.atan2(z, x) / (2 * Math.PI) + 1) % 1) * PLUG_SIDES);
    reach[side] = Math.min(reach[side] ?? Infinity, Math.hypot(x, z));
  }
  const known = reach.filter((far) => far < Infinity);
  if (known.length === 0) return;
  const least = Math.min(...known);
  const add = (x: number, z: number): number => {
    const at = cloth.position.length / 3;
    cloth.position.push((neck[0] ?? 0) + x, height, (neck[2] ?? 0) + z);
    cloth.normal.push(0, 1, 0);
    cloth.uv.push(darkUv[0], darkUv[1]);
    cloth.joint.push(chest, 0, 0, 0);
    cloth.weight.push(1, 0, 0, 0);
    return at;
  };
  const centre = add(0, 0);
  const ring = reach.map((far, side) => {
    const angle = ((side + 0.5) / PLUG_SIDES) * 2 * Math.PI;
    const out = far < Infinity ? far : least;
    return add(Math.cos(angle) * out, Math.sin(angle) * out);
  });
  for (let i = 0; i < PLUG_SIDES; i += 1)
    cloth.index.push(centre, ring[(i + 1) % PLUG_SIDES] ?? 0, ring[i] ?? 0);
}

/**
 * Closes every open loop whose vertices are mostly moved by one of `joints`.
 * Returns what it closed: the joint that leads each loop and how many edges it has.
 */
export function capLoops(
  cloth: ClothArrays,
  jointNames: readonly string[],
  joints: ReadonlySet<string>,
  darkUv: readonly [number, number],
): string[] {
  const welded = weld(Float32Array.from(cloth.position));
  const size = welded.length;
  const uses = new Map<number, number>();
  const edges: [number, number][] = [];
  for (let t = 0; t < cloth.index.length; t += 3) {
    for (let e = 0; e < 3; e += 1) {
      const a = cloth.index[t + e] ?? 0;
      const b = cloth.index[t + ((e + 1) % 3)] ?? 0;
      const wa = welded[a] ?? 0;
      const wb = welded[b] ?? 0;
      const key = Math.min(wa, wb) * size + Math.max(wa, wb);
      uses.set(key, (uses.get(key) ?? 0) + 1);
      edges.push([a, b]);
    }
  }
  /*
   * Open edges, each from its first corner to its second, by welded corner.
   * A corner where two open loops touch has two ways on; each is walked once.
   */
  const onward = new Map<number, [number, number][]>();
  for (const [a, b] of edges) {
    const wa = welded[a] ?? 0;
    const wb = welded[b] ?? 0;
    if (uses.get(Math.min(wa, wb) * size + Math.max(wa, wb)) !== 1) continue;
    const list = onward.get(wa);
    if (list === undefined) onward.set(wa, [[a, b]]);
    else list.push([a, b]);
  }
  const lead = (v: number): string => {
    let best = 0;
    for (let k = 1; k < 4; k += 1)
      if ((cloth.weight[v * 4 + k] ?? 0) > (cloth.weight[v * 4 + best] ?? 0)) best = k;
    return jointNames[cloth.joint[v * 4 + best] ?? 0] ?? '';
  };

  const capped: string[] = [];
  for (const start of onward.keys()) {
    for (;;) {
      const loop: number[] = [];
      let at = start;
      for (;;) {
        const edge = onward.get(at)?.pop();
        if (edge === undefined) break;
        loop.push(edge[0]);
        at = welded[edge[1]] ?? 0;
        if (at === start) break;
      }
      if (loop.length === 0) break;
      closeLoop(at === start ? loop : []);
    }
  }
  return capped;

  function closeLoop(loop: number[]): void {
    if (loop.length < 3) return;
    if (loop.filter((v) => joints.has(lead(v))).length * 2 < loop.length) return;

    /* The middle of the loop, moved by what moves the loop. */
    const middle = [0, 0, 0];
    const weights = new Map<number, number>();
    for (const v of loop) {
      for (let axis = 0; axis < 3; axis += 1)
        middle[axis] = (middle[axis] ?? 0) + (cloth.position[v * 3 + axis] ?? 0) / loop.length;
      for (let k = 0; k < 4; k += 1) {
        const joint = cloth.joint[v * 4 + k] ?? 0;
        weights.set(joint, (weights.get(joint) ?? 0) + (cloth.weight[v * 4 + k] ?? 0));
      }
    }
    const top = [...weights].sort((x, y) => y[1] - x[1]).slice(0, 4);
    const total = top.reduce((sum, [, weight]) => sum + weight, 0) || 1;
    /* The cap faces the way the cloth's own winding closes: out of the leg. */
    const normal = [0, 0, 0];
    for (let i = 0; i < loop.length; i += 1) {
      const a = loop[i] ?? 0;
      const b = loop[(i + 1) % loop.length] ?? 0;
      const u = [0, 1, 2].map((axis) => (cloth.position[b * 3 + axis] ?? 0) - (middle[axis] ?? 0));
      const w = [0, 1, 2].map((axis) => (cloth.position[a * 3 + axis] ?? 0) - (middle[axis] ?? 0));
      normal[0] = (normal[0] ?? 0) + (u[1] ?? 0) * (w[2] ?? 0) - (u[2] ?? 0) * (w[1] ?? 0);
      normal[1] = (normal[1] ?? 0) + (u[2] ?? 0) * (w[0] ?? 0) - (u[0] ?? 0) * (w[2] ?? 0);
      normal[2] = (normal[2] ?? 0) + (u[0] ?? 0) * (w[1] ?? 0) - (u[1] ?? 0) * (w[0] ?? 0);
    }
    const length = Math.hypot(normal[0] ?? 0, normal[1] ?? 0, normal[2] ?? 0) || 1;
    const add = (position: readonly number[], joint: number[], weight: number[]): number => {
      const v = cloth.position.length / 3;
      cloth.position.push(position[0] ?? 0, position[1] ?? 0, position[2] ?? 0);
      cloth.normal.push(
        (normal[0] ?? 0) / length,
        (normal[1] ?? 0) / length,
        (normal[2] ?? 0) / length,
      );
      cloth.uv.push(darkUv[0], darkUv[1]);
      cloth.joint.push(...joint);
      cloth.weight.push(...weight);
      return v;
    };
    const sunk = (at: readonly number[], share: number): number[] =>
      [0, 1, 2].map(
        (axis) =>
          (at[axis] ?? 0) +
          ((middle[axis] ?? 0) - (at[axis] ?? 0)) * share -
          ((normal[axis] ?? 0) / length) * RECESS,
      );
    const centre = add(
      sunk(middle, 0),
      [0, 1, 2, 3].map((k) => top[k]?.[0] ?? 0),
      [0, 1, 2, 3].map((k) => (top[k]?.[1] ?? 0) / total),
    );
    const rim = loop.map((v) =>
      add(
        cloth.position.slice(v * 3, v * 3 + 3),
        cloth.joint.slice(v * 4, v * 4 + 4),
        cloth.weight.slice(v * 4, v * 4 + 4),
      ),
    );
    const floor = loop.map((v) =>
      add(
        sunk(cloth.position.slice(v * 3, v * 3 + 3), 0.1),
        cloth.joint.slice(v * 4, v * 4 + 4),
        cloth.weight.slice(v * 4, v * 4 + 4),
      ),
    );
    /* The inside of the sleeve, seen from its open end, and the dark at the bottom of it. */
    for (let i = 0; i < rim.length; i += 1) {
      const j = (i + 1) % rim.length;
      cloth.index.push(rim[j] ?? 0, rim[i] ?? 0, floor[i] ?? 0);
      cloth.index.push(rim[j] ?? 0, floor[i] ?? 0, floor[j] ?? 0);
      cloth.index.push(floor[j] ?? 0, floor[i] ?? 0, centre);
    }
    capped.push(`${lead(loop[0] ?? 0)} ${String(loop.length)}`);
  }
}
