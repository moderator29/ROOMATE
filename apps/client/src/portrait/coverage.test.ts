/**
 * Every raccoon with a model has both his portraits, and they are real files.
 *
 * A missing portrait degrades quietly — `RaccoonMark` keeps the flat drawing
 * and nothing in the console complains — which is right for a player and
 * wrong for us: the whole point of the work is that the interface shows the
 * real character, and a raccoon added to `characters.ts` by somebody who did
 * not run `pnpm portraits` would silently go back to being a sticker. This
 * is the test that says so.
 */

import { existsSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CHARACTERS } from '@roomate/content';
import { PORTRAIT_VARIANT_NAMES, PORTRAIT_VARIANTS } from './framing.ts';

const PORTRAITS = fileURLToPath(new URL('../../public/assets/portraits', import.meta.url));

/** The smallest real portrait in the set is a 192 px head at about 12 kB. */
const SMALLEST_REAL_FILE = 4000;

const modelled = CHARACTERS.filter((character) => character.model !== null);

describe('the rendered portraits', () => {
  it('has a cast to render', () => {
    expect(modelled.length).toBeGreaterThan(0);
  });

  for (const character of modelled) {
    for (const variant of PORTRAIT_VARIANT_NAMES) {
      it(`has a ${variant} portrait of ${character.id}`, () => {
        const file = join(PORTRAITS, `${character.id}-${variant}.png`);
        expect(existsSync(file), `${file} is missing: run pnpm portraits`).toBe(true);
        expect(statSync(file).size).toBeGreaterThan(SMALLEST_REAL_FILE);
      });
    }
  }

  it('keeps the whole set inside its weight budget', () => {
    // These load with the screen that needs them, not with the bundle, so
    // they are not first-load bytes. They are still committed assets, and a
    // set that doubles in size should be a decision somebody took on purpose
    // rather than a side effect of a tweak to the framing.
    const total = modelled.reduce(
      (sum, character) =>
        sum +
        PORTRAIT_VARIANT_NAMES.reduce((inner, variant) => {
          const file = join(PORTRAITS, `${character.id}-${variant}.png`);
          return inner + (existsSync(file) ? statSync(file).size : 0);
        }, 0),
      0,
    );
    expect(total).toBeLessThan(2_500_000);
  });

  it('renders at the size the framing says it does', () => {
    // A PNG's width and height sit at bytes 16 to 24 of the IHDR chunk, which
    // is always the first chunk. Reading them is cheaper than a decoder and
    // catches the one mistake that matters: a batch rendered at the wrong
    // size, which looks fine in a contact sheet and soft on a phone.
    for (const variant of PORTRAIT_VARIANT_NAMES) {
      const first = modelled[0];
      expect(first).toBeDefined();
      if (!first) return;
      const file = join(PORTRAITS, `${first.id}-${variant}.png`);
      if (!existsSync(file)) continue;
      const header = readPngSize(file);
      expect(header).toEqual(PORTRAIT_VARIANTS[variant].pixels);
    }
  });
});

function readPngSize(file: string): { readonly width: number; readonly height: number } {
  const bytes = readFileSync(file);
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}
