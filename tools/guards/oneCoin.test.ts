/**
 * One coin in the interface: the R the shop prices things with.
 *
 * Three drawings had grown up side by side, a crowned coin in the top bar, a
 * stack of plain ones on rows and the R in the shop, so one purse looked like
 * three currencies (22 December). A filled coin is `/brand/coin.svg` or the
 * kit's `Price`; a glyph is `Coins` from `ui/icons`. All of them draw the
 * same letter.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const CLIENT = resolve(import.meta.dirname, '../../apps/client');
const SRC = join(CLIENT, 'src');
const BRAND = join(CLIENT, 'public/brand');
const THE_R = 'M9.5 16V8h3.2a2.4 2.4 0 0 1 0 4.8H9.5m3 0 2.2 3.2';

const read = (path: string): string => readFileSync(path, 'utf8');
const sources = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter(
  (path) => /\.(tsx?|css)$/.test(path) && !/\.test\.tsx?$/.test(path),
);

describe('one coin', () => {
  it('draws the same letter in the file, the price and the glyph', () => {
    for (const path of [
      join(BRAND, 'coin.svg'),
      join(BRAND, 'coin-stack.svg'),
      join(BRAND, 'coin-plus.svg'),
      join(SRC, 'kit/Price.tsx'),
      join(SRC, 'ui/icons/coin.ts'),
    ]) {
      expect(read(path), path).toContain(THE_R);
    }
  });

  it('is drawn nowhere else', () => {
    const drawn = sources.filter((path) => read(join(SRC, path)).includes(THE_R));
    expect(drawn.sort()).toEqual(['kit/Price.tsx', 'ui/icons/coin.ts']);
  });

  it('leaves no other coin on the icon list', () => {
    const others = ['ui/icons/index.ts', 'ui/icons/site.ts'].flatMap(
      (path) =>
        read(join(SRC, path)).match(
          /\bLucide\.(?:Coins|CircleDollarSign|BadgeCent|CircleStar)\b|\bCoins as\b/g,
        ) ?? [],
    );
    expect(others).toEqual([]);
  });

  it('points every coin picture at a file from the same set', () => {
    const pictures = sources.flatMap(
      (path) => read(join(SRC, path)).match(/[\w/-]*coin[\w-]*\.(?:svg|png|webp|jpg)/gi) ?? [],
    );
    expect(pictures.length).toBeGreaterThan(0);
    expect(new Set(pictures)).toEqual(new Set(['/brand/coin.svg']));
  });
});
