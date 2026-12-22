/**
 * One coin in the interface: the kit's `Coin`, ROOMATE's R on a gold disc.
 *
 * Three drawings had grown up side by side, a crowned coin in the top bar, a
 * stack of plain ones on rows and the R in the shop, so one purse looked like
 * three currencies (22 December). A filled coin is `Coin` or `Price` from the
 * kit; a glyph is `Coins` from `ui/icons`. Both draw the same letter. The
 * crowned `brand/coin.svg` belongs to the wordmark and is never money.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = resolve(import.meta.dirname, '../../apps/client/src');
const THE_R = 'M9 17V7h3.6a3 3 0 0 1 0 6H9m3.4 0 2.9 4';

/** Still on the crowned coin, waiting for their own lane. This list only gets shorter. */
const STILL_CROWNED = ['screens/parts/Coins.tsx'];

const read = (path: string): string => readFileSync(join(SRC, path), 'utf8');
const sources = readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter(
  (path) => /\.(tsx?|css)$/.test(path) && !/\.test\.tsx?$/.test(path),
);

describe('one coin', () => {
  it('draws the same letter on the coin and the glyph, and nowhere else', () => {
    const drawn = sources.filter((path) => read(path).includes(THE_R));
    expect(drawn.sort()).toEqual(['kit/Price.tsx', 'ui/icons/coin.ts']);
  });

  it('leaves no other coin on the icon list', () => {
    const others = ['ui/icons/index.ts', 'ui/icons/site.ts'].flatMap(
      (path) =>
        read(path).match(
          /\bLucide\.(?:Coins|CircleDollarSign|BadgeCent|CircleStar)\b|\bCoins as\b/g,
        ) ?? [],
    );
    expect(others).toEqual([]);
  });

  it("never draws the wordmark's coin, or any other picture of one, as money", () => {
    const pictured = sources.filter((path) =>
      /[\w/-]*coin[\w-]*\.(?:svg|png|webp|jpg)/i.test(read(path)),
    );
    expect(pictured.sort()).toEqual(STILL_CROWNED);
  });
});
