import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ShaderChunk, ShaderLib } from 'three';
import { describe, expect, it } from 'vitest';
import { keepPixelsGood } from './goodPixels.ts';

const SRC = join(import.meta.dirname, '..');

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return files(path);
    return /\.tsx?$/.test(entry.name) && !entry.name.includes('.test.') ? [path] : [];
  });

describe('no bad pixel leaves a surface', () => {
  it('the guard is there once, however often it is asked for', () => {
    keepPixelsGood();
    keepPixelsGood();
    expect(ShaderChunk.tonemapping_fragment.split('floatBitsToUint')).toHaveLength(2);
  });

  it('every surface that is drawn goes through it', () => {
    for (const kind of ['standard', 'physical', 'basic', 'lambert', 'points', 'sprite'] as const) {
      expect(ShaderLib[kind].fragmentShader, kind).toContain('#include <tonemapping_fragment>');
    }
  });

  it('whatever draws in the game brings it along', () => {
    for (const file of ['render/PostStack.tsx', 'scene/HouseScene.tsx', 'world/StreetScene.tsx']) {
      expect(readFileSync(join(SRC, file), 'utf8'), file).toMatch(
        /import '[./]*(render\/)?goodPixels\.ts'/,
      );
    }
  });

  it('no shader raises an unguarded "one less a dot product" to a power', () => {
    /* A dot product of two unit vectors may be a hair over one. */
    const bad = /pow\(\s*1\.0 - (abs\(|max\()?\s*dot\(/;
    const found = files(SRC).filter((file) => bad.test(readFileSync(file, 'utf8')));
    expect(found.map((file) => file.slice(SRC.length + 1))).toEqual([]);
  });
});
