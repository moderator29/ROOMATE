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

/**
 * Closes every open loop whose vertices are mostly moved by one of `joints`.
 * Returns what it closed: the joint that leads each loop and how many edges it has.
 */
export function capLoops(
  cloth: ClothArrays,
  jointNames: readonly string[],
  joints: ReadonlySet<string>,
  darkUv: readonly [number, number],
  /**
   * Let a leg's hem down to this height before it is closed, by joint name:
   * a trouser cut to meet a shoe stops short of a lower shoe or a bare
   * ankle. The cloth's last line of colour is carried down with it.
   */
  dropTo: Readonly<Record<string, number>> = {},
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

    /* A hem let down: a second ring under the first, joined to it, and that ring is closed. */
    const drop = dropTo[lead(loop[0] ?? 0)];
    if (drop !== undefined) {
      const lower = loop.map((v) => {
        const at = cloth.position.length / 3;
        cloth.position.push(
          cloth.position[v * 3] ?? 0,
          Math.min(cloth.position[v * 3 + 1] ?? 0, drop),
          cloth.position[v * 3 + 2] ?? 0,
        );
        cloth.normal.push(...cloth.normal.slice(v * 3, v * 3 + 3));
        cloth.uv.push(...cloth.uv.slice(v * 2, v * 2 + 2));
        cloth.joint.push(...cloth.joint.slice(v * 4, v * 4 + 4));
        cloth.weight.push(...cloth.weight.slice(v * 4, v * 4 + 4));
        return at;
      });
      for (let i = 0; i < loop.length; i += 1) {
        const a = loop[i] ?? 0;
        const b = loop[(i + 1) % loop.length] ?? 0;
        const la = lower[i] ?? 0;
        const lb = lower[(i + 1) % loop.length] ?? 0;
        /* The open edge ran a to b; the new cloth runs it b to a, as its neighbour would. */
        cloth.index.push(b, a, la, b, la, lb);
      }
      loop = lower;
    }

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
    const centre = add(
      middle,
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
    for (let i = 0; i < rim.length; i += 1)
      cloth.index.push(rim[(i + 1) % rim.length] ?? 0, rim[i] ?? 0, centre);
    capped.push(`${lead(loop[0] ?? 0)} ${String(loop.length)}`);
  }
}
