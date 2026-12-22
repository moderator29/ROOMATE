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

describe('the denim jacket as it is cut', () => {
  it('has its six copper buttons, and the back of its collar whole', async () => {
    const jacket = await readBody(
      resolve(import.meta.dirname, '../../../apps/client/public/assets/garments/denim-jacket.glb'),
    );
    const index = withoutCaps(jacket.index, jacket.uv);
    const beside = neighbours(index, weld(jacket.position));
    const seen = new Set<number>();
    const sizes: number[] = [];
    for (let start = 0; start < index.length / 3; start += 1) {
      if (seen.has(start)) continue;
      const stack = [start];
      seen.add(start);
      let size = 0;
      for (let t = stack.pop(); t !== undefined; t = stack.pop()) {
        size += 1;
        for (let e = 0; e < 3; e += 1) {
          const n = beside[t * 3 + e] ?? -1;
          if (n < 0 || seen.has(n)) continue;
          seen.add(n);
          stack.push(n);
        }
      }
      sizes.push(size);
    }
    expect(sizes.filter((size) => size > 20 && size < 60)).toHaveLength(6);
    /* The middle of the back collar stood in a notch down to 0.27: the head moves it. */
    let top = -Infinity;
    for (let v = 0; v < jacket.position.length / 3; v += 1)
      if (Math.abs(jacket.position[v * 3] ?? 1) < 0.05 && (jacket.position[v * 3 + 2] ?? 1) < 0.12)
        top = Math.max(top, jacket.position[v * 3 + 1] ?? 0);
    expect(top).toBeGreaterThan(0.32);
  });
});
