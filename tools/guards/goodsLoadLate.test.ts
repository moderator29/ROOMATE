/**
 * The shop's goods load with a shop, never before it.
 *
 * Three hundred makers, their labels and their tables are about as much
 * script as the flat itself. Nothing on the way into the game may pull them
 * in: the only door is the `import()` in `scene/props/LateGoods.tsx`, and
 * outside the shop nobody reads the models' tables by name.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const SRC = fileURLToPath(new URL('../../apps/client/src/', import.meta.url));
const GOODS = join('scene', 'props', 'goods') + sep;
/** Pages of their own, and files no build ever reaches. */
const NOT_THE_GAME = [`dev${sep}`, join('portrait', 'objects.ts'), GOODS];

const files = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
  .filter((path) => /\.tsx?$/.test(path) && !/\.(test|testkit)\.tsx?$/.test(path))
  .filter((path) => !NOT_THE_GAME.some((folder) => path.startsWith(folder)));

/** The tables that weigh: rows, sizes, solids and stock lists. */
const TABLES =
  /\b(GOODS_PROPS|GOODS_IDS|GOODS_HELD|GOODS_BAYS|GOODS_BAY_NAMES|HANDLE_AT|goodsProp)\b/;

/** Static imports that bring code with them: `import type` brings none. */
const codeImports = (text: string): string[] =>
  [...text.matchAll(/^import\s+(?!type\b)[^;]*?from\s+'([^']+)'/gms)].map(([, from]) => from ?? '');

/** What a file asks for by path, from the client's source folder. */
const target = (file: string, from: string): string =>
  from.startsWith('.') ? relative(SRC, join(SRC, file, '..', from)) : from;

describe('the shop goods', () => {
  it('looks at the whole client', () => {
    expect(files.length).toBeGreaterThan(500);
    expect(files).toContain(join('scene', 'props', 'registry.ts'));
  });

  it('are reached only through the late door', () => {
    const early = files.filter((file) =>
      codeImports(readFileSync(join(SRC, file), 'utf8')).some((from) =>
        `${target(file, from)}`.startsWith(GOODS),
      ),
    );
    expect(early).toEqual([]);
    const door = readFileSync(join(SRC, 'scene', 'props', 'LateGoods.tsx'), 'utf8');
    expect(door).toMatch(/import\('\.\/goods\/ShopGoods\.tsx'\)/);
  });

  it('keep their tables with them', () => {
    const readers = files.filter((file) => {
      const text = readFileSync(join(SRC, file), 'utf8');
      return [...text.matchAll(/^import\s+(?!type\b)([^;]*?)from\s+'@roomate\/content'/gms)].some(
        ([, names]) => TABLES.test(names ?? ''),
      );
    });
    expect(readers).toEqual([]);
  });

  it('leave the till with the bare list of ids', () => {
    const sale = readFileSync(
      fileURLToPath(new URL('../../packages/content/src/props/goodsSale.ts', import.meta.url)),
      'utf8',
    );
    expect(codeImports(sale)).toEqual(['./goodsIds.js']);
  });
});
