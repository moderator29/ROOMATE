/**
 * What is solid is the same on every device.
 *
 * Gull Point's hired loungers were laid out by graphics tier, so one phone's
 * raccoon walked where another's was stopped, and no server could have
 * agreed with both. A tier may change how a solid thing is drawn, never
 * whether it is there. So the files that say what is solid, and everything
 * they import, may not ask what the device is.
 */

import { existsSync, globSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = resolve(import.meta.dirname, '../..');

/** Every way a file here can learn what device or graphics setting it is on. */
const ASKS_THE_DEVICE =
  /\b(GRAPHICS_TIERS|GraphicsTier|COAST_DETAIL|CoastDetail|useCoastDetail|useGraphicsTier|tierFor|deviceHint|matchMedia|devicePixelRatio)\b/;

/** A declaration that says what is solid: a function returning it, or a constant holding it. */
const SAYS_WHAT_IS_SOLID =
  /function \w+\([^{]*\): (readonly )?(Obstacles|Bounds\[\])|const \w*OBSTACLES\b|const \w+: (Obstacles|Bounds)\b[^=]*=/;

const read = (file: string): string => readFileSync(file, 'utf8');
/** The code without its comments, which may name anything. */
const code = (file: string): string =>
  read(file)
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');

const solids = globSync(['apps/client/src/**/*.ts', 'packages/{sim,world}/src/**/*.ts'], {
  cwd: ROOT,
})
  .filter((file) => !/\.test\.ts$|\/dev\/|film/.test(file))
  .map((file) => join(ROOT, file))
  .filter((file) => SAYS_WHAT_IS_SOLID.test(code(file)));

/** Every file `from` reaches through its own relative imports, itself included. */
function reached(from: string): Set<string> {
  const seen = new Set<string>();
  const queue = [from];
  for (let file = queue.pop(); file !== undefined; file = queue.pop()) {
    if (seen.has(file)) continue;
    seen.add(file);
    for (const match of code(file).matchAll(/(?:import|export)\s[^;]*?from '(\.[^']+)'/g)) {
      if (match[0].startsWith('import type')) continue;
      const path = resolve(dirname(file), match[1] ?? '');
      const target = [path, path.replace(/\.js$/, '.ts'), path.replace(/\.js$/, '.tsx')].find(
        (candidate) => /\.tsx?$/.test(candidate) && existsSync(candidate),
      );
      if (target !== undefined) queue.push(target);
    }
  }
  return seen;
}

describe('what is solid', () => {
  it('finds the files that say so', () => {
    const names = solids.map((file) => relative(ROOT, file));
    expect(names).toContain('packages/sim/src/world/obstacles.ts');
    expect(names).toContain('apps/client/src/world/marketRow.ts');
    expect(names).toContain('apps/client/src/world/coast/play/coastGround.ts');
    expect(names).toContain('apps/client/src/world/airport/securityBarrier.ts');
  });

  it('never depends on the device', () => {
    const asking = solids.flatMap((solid) =>
      [...reached(solid)]
        .filter((file) => ASKS_THE_DEVICE.test(code(file)))
        .map((file) => `${relative(ROOT, solid)} reaches ${relative(ROOT, file)}`),
    );
    expect(asking).toEqual([]);
  });
});
