import { readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  CROWD_LOD,
  CROWD_MODEL_DIR,
  CROWD_MODEL_IDS,
} from '../../packages/content/src/city/crowd.ts';
import { openGlb, type Described } from '../characters/glbBlocks.ts';
import { readAt } from './readMoments.ts';

const DIR = resolve(
  import.meta.dirname,
  '../../apps/client/public',
  CROWD_MODEL_DIR.replace(/^\//, ''),
  'crowd',
);

describe('reading a clip at a moment', () => {
  const half = Math.SQRT1_2;
  const turn = {
    times: Float32Array.from([0, 1]),
    values: Float32Array.from([0, 0, 0, 1, 0, 0, half, half]),
  };

  it('turns the short way round, and stays long', () => {
    const [, , z = 0, w = 0] = readAt(turn, false, 0.5);
    expect(Math.atan2(z, w) * 2).toBeCloseTo(Math.PI / 4, 5);
    expect(Math.hypot(z, w)).toBeCloseTo(1, 6);
  });

  it('holds a stepped key, the first before it begins and the last after', () => {
    expect(readAt(turn, true, 0.9)[3]).toBe(1);
    expect(readAt(turn, false, -1)[3]).toBe(1);
    expect(readAt(turn, false, 2)[3]).toBeCloseTo(half, 6);
  });
});

/* Every place with people in it waits for all of them: whole clips made them 3.5 MB (24 December). */
it.each(CROWD_MODEL_IDS)('%s carries only the moments the far crowd reads', (id) => {
  const file = resolve(DIR, `${id}.glb`);
  const { gltf } = openGlb<
    Described & {
      readonly accessors: { readonly count: number }[];
      readonly animations: { readonly name: string; readonly samplers: { input: number }[] }[];
    }
  >(readFileSync(file));
  const keys = Object.fromEntries(
    gltf.animations.map(({ name, samplers }) => [
      name,
      [...new Set(samplers.map(({ input }) => gltf.accessors[input]?.count))],
    ]),
  );
  expect(keys).toEqual({ idle: [1], walk: [CROWD_LOD.walkFrames + 1] });
  expect(statSync(file).size).toBeLessThan(90_000);
});
