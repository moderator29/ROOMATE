import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { withoutCaps } from '../../../apps/client/src/scene/liftedFit.ts';
import { cutLegs, cutSleeves } from './tailor.ts';
import { neighbours, weld } from './segment.ts';
import { readBody } from './skin.ts';

describe('the suit as it is cut', () => {
  it('is one piece of cloth: none of the Banker’s ruff came with it', async () => {
    const suit = await readBody(
      resolve(import.meta.dirname, '../../../apps/client/public/assets/garments/full-suit.glb'),
    );
    const index = withoutCaps(suit.index, suit.uv);
    const beside = neighbours(index, weld(suit.position));
    const seen = new Set([0]);
    const stack = [0];
    for (let t = stack.pop(); t !== undefined; t = stack.pop())
      for (let e = 0; e < 3; e += 1) {
        const n = beside[t * 3 + e] ?? -1;
        if (n < 0 || seen.has(n)) continue;
        seen.add(n);
        stack.push(n);
      }
    expect(seen.size).toBe(index.length / 3);
  });

  it('cuts a sleeve off square, through its triangles', () => {
    const cloth = {
      position: [0, 0, 0, 1, 0, 0, 0, 1, 0],
      normal: [0, 0, 1, 0, 0, 1, 0, 0, 1],
      uv: [0, 0, 1, 0, 0, 1],
      joint: new Array<number>(12).fill(0),
      weight: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      index: [0, 1, 2],
    };
    cutSleeves(cloth, 0.5);
    const xs = cloth.index.map((v) => cloth.position[v * 3] ?? 0);
    expect(Math.max(...xs)).toBeCloseTo(0.5, 6);
    expect(xs.filter((x) => Math.abs(x - 0.5) < 1e-6).length).toBeGreaterThanOrEqual(2);
    expect(cloth.index.length).toBe(6);
  });

  it('cuts a trouser leg off level', () => {
    const cloth = {
      position: [0, 0, 0, 1, 0, 0, 0, -1, 0],
      normal: [0, 0, 1, 0, 0, 1, 0, 0, 1],
      uv: [0, 0, 1, 0, 0, 1],
      joint: new Array<number>(12).fill(0),
      weight: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
      index: [0, 1, 2],
    };
    cutLegs(cloth, -0.6);
    expect(Math.min(...cloth.index.map((v) => cloth.position[v * 3 + 1] ?? 0))).toBeCloseTo(
      -0.6,
      6,
    );
  });
});
