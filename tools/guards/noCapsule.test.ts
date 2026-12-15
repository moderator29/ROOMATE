/**
 * No raccoon is ever drawn as a capsule (FL-01, 15 December).
 *
 * The founder and the review both saw brown and red capsules standing in
 * for raccoons while their models loaded. A waiting raccoon is now only his
 * soft shadow on the floor (`scene/ArrivingShadow.tsx`), and one with no
 * model wears the stand-in body. This keeps a capsule from coming back into
 * any scene the player can see; the dev model viewer is the one exception.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..', '..');
const CLIENT = join(ROOT, 'apps', 'client', 'src');
const ALLOWED = new Set(['apps/client/src/dev/assets/ModelViewer.tsx']);

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

describe('no capsule raccoons', () => {
  it('draws no capsule anywhere in the client', () => {
    const found = sources(CLIENT)
      .map((path) => relative(ROOT, path).split('\\').join('/'))
      .filter((path) => !ALLOWED.has(path))
      .filter((path) =>
        /capsuleGeometry|CapsuleGeometry|CapsuleRig/.test(readFileSync(join(ROOT, path), 'utf8')),
      );
    expect(found).toEqual([]);
  });
});
