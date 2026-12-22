/**
 * A shader's key says which code it is, never whose it is.
 *
 * three builds one shader for every different `customProgramCacheKey`. A key
 * with a raccoon's name, an id or a number in it builds the same code again
 * for each of them, and a phone builds every one on first use. A fixed name
 * is always safe. A key made from something is right only where that thing
 * is written into the shader's own text, and those places are listed here.
 * Everything else joins a family: `render/foundation/shaderFamily.ts`.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

const SOURCE = join(import.meta.dirname, '../../apps/client/src');

/** The key as written, and why its code really does change with it. */
const CODE_CHANGES_WITH: Readonly<Record<string, readonly string[]>> = {
  /* The weave of each kind of cloth is its own code. */
  'scene/fabric.ts': ['`roomate-fabric-${kind}`'],
  /* Which raccoon wears gold or shades, and their exposure, are written in. */
  'scene/studio/characterMaterial.ts': ['`roomate-character-${characterId}`'],
  /* Leaves sway and solid things do not; a wall's tile size and a glass edge's strength are written in. */
  'scene/props/materials.ts': [
    'cacheKey(sway)',
    '`roomate-${id}`',
    '`roomate-edged-glass|${String(edge.power)}|${String(edge.opacity)}`',
  ],
  /* Sizes in metres written in as numbers. */
  'world/city/worldTiled.ts': ['`roomate-stone-${tileMetres}`'],
  'world/sea/boats/boatLettering.ts': ['`boat-plate-${sx}-${sy}`'],
  'world/sea/harbour/harbourTextures.ts': ['`harbour-world-uv-${key}`'],
  /* A look's board width and direction, a road's kind, a ground's pattern. */
  'world/building/kit/materials.ts': ['`kit-facade-${set}`'],
  'world/road/roadMaterials.ts': ["`road-${kind}-${options.puddles ? 'p' : 'n'}`"],
  'world/districtMaterials.ts': ["`roomate-${ground ?? 'grain'}`"],
  'world/homes/laneMaterials.ts': ['key'],
  /* A car's snow reads its own depth for each car; a roof's does not. Two codes, two names. */
  'world/winter/snowCover.ts': ["`${key()}-roomate-snow${car === null ? '' : '-car'}`"],
  'render/foundation/shaderFamily.ts': ['`${key()}-${family}`'],
  /* Owed, not right: one face's code is every face's. To become a fixed `-face`. */
  'scene/face/faceMesh.ts': ['`${beforeKey()}-face-${key}`'],
};

const ASSIGNED = /\.customProgramCacheKey\s*=\s*([\s\S]*?);\s*\n/g;
const TEXT = `(?:'[^']*'|\`(?:\\$\\{\\w+\\(\\)\\})?[^\`$]*\`)`;
/** Another material's key carried over, a fixed name, one added to the key before it, or a choice of two. */
const FIXED = new RegExp(`^(?:${TEXT}|\\(?\\w+ \\? ${TEXT} : ${TEXT}\\)?)$`);

/** The keys in a file's text that are made from something. */
function madeKeys(text: string): string[] {
  return [...text.matchAll(ASSIGNED)]
    .map((found) => (found[1] ?? '').replace(/^\(\)(?:: string)? =>\s*/, '').trim())
    .filter((key) => !/^[\w.]+\.customProgramCacheKey(?:\.bind\(\w+\))?$/.test(key))
    .filter((key) => !FIXED.test(key));
}

it('no shader key holds a name, an id or a number its code does not', () => {
  const faults: string[] = [];
  for (const path of readdirSync(SOURCE, { recursive: true, encoding: 'utf8' })) {
    if (!/\.tsx?$/.test(path) || /\.test\.tsx?$/.test(path)) continue;
    const known = CODE_CHANGES_WITH[path] ?? [];
    for (const key of madeKeys(readFileSync(join(SOURCE, path), 'utf8')))
      if (!known.includes(key)) faults.push(`${path}: ${key}`);
  }
  expect(
    faults,
    'Give the shader a fixed name, or join a family in render/foundation/shaderFamily.ts. ' +
      'If the thing in the key is written into the shader text, list it in this file and say what it changes.',
  ).toEqual([]);
});

it('knows a fixed key from a made one', () => {
  const at = (key: string): string[] => madeKeys(`m.customProgramCacheKey = ${key};\n`);
  for (const fixed of [
    "() => 'boat-hull'",
    '() => `${key()}-snow`',
    "() => (glass ? 'a' : 'b')",
    'other.customProgramCacheKey.bind(other)',
  ])
    expect(at(fixed)).toEqual([]);
  for (const made of ['() => `tower-${id}`', '() => name', '() => `${key()}-${size}`'])
    expect(at(made)).toHaveLength(1);
});
