// guard: this file names forbidden words in order to forbid them.
/**
 * The engine may not know what country it is in.
 *
 * `CLAUDE.md` section 5 and `01-ARCHITECTURE.md` section 2 make this an
 * invariant rather than a habit: no real country, city, currency symbol,
 * flag or landmark may appear in the world engine or in the seed city's
 * data. Countries arrive later as packs. This test is the guard.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The whole world engine and the whole of content.
 *
 * It used to scan `content/src/city` only, which is how one named national
 * dish sat on the base catalogue's shelf until a human noticed. Content is
 * where the game's data lives, so content is what has to be neutral.
 */
const ROOTS = [
  fileURLToPath(new URL('.', import.meta.url)),
  fileURLToPath(new URL('../../content/src', import.meta.url)),
];

function filesUnder(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return filesUnder(path);
    return path.endsWith('.ts') ? [path] : [];
  });
}

/**
 * A handful of each kind. A full list belongs in the pack registry's lint.
 *
 * The second group is the founder's standing rule of 2026-12-06: our place,
 * district, transport and screen names are our own inventions and read
 * international. Nothing is lifted from a reference screenshot, and no real
 * carrier, transit network or operator is named anywhere in the world.
 */
const FORBIDDEN = [
  // Real countries, cities and landmarks.
  'Lagos',
  'London',
  'Tokyo',
  'Nigeria',
  'Japan',
  'America',
  'Eiffel',
  'Oshodi',
  // Real money.
  'naira',
  'dollar',
  'euro',
  'sterling',
  'yen',
  // Real carriers, transit networks and operators.
  'Uber',
  'Bolt',
  'Oyster',
  'Suica',
  'Metrocard',
  'Danfo',
  'Keke',
  // Other studios' games and franchises, which are reference material only.
  'Sims',
  'Animal Crossing',
  'Stardew',
  'Roblox',
  'Minecraft',
  'Raccoo Venture',
];

/*
 * A dollar sign is also JavaScript: a template literal and a regular
 * expression both carry one honestly. What is banned is a dollar *amount*,
 * so the guard looks for the symbol in front of a number.
 */
const SYMBOLS = /[£€¥₦₹]|\$\s?\d/;

/** The exact line a file uses to declare itself a guard. */
const GUARD_MARK = '// guard: this file names forbidden words in order to forbid them.';

describe('the world engine is country-neutral', () => {
  /*
   * A guard has to name the word it forbids, so a guard says so in one
   * exact line and this test skips it. Nothing else is exempt, and an
   * exemption is visible in the file it applies to rather than in a list
   * somewhere else that nobody reads.
   */
  const files = ROOTS.flatMap(filesUnder).filter(
    (path) => !readFileSync(path, 'utf8').includes(GUARD_MARK),
  );

  it('reads every file it is guarding', () => {
    expect(files.length).toBeGreaterThan(8);
  });

  it('names no real country, city, landmark, carrier or other studio', () => {
    // Whole words only. A plain substring search called `aubergine` and
    // `yam-tuber` carriers, which is the kind of false alarm that gets a
    // guard switched off.
    const patterns = FORBIDDEN.map(
      (word) => [word, new RegExp(`\\b${word.replace(/ /g, '\\s+')}\\b`, 'i')] as const,
    );
    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      for (const [word, pattern] of patterns) {
        expect(pattern.test(text), `${file}: ${word}`).toBe(false);
      }
    }
  });

  it('lets no currency symbol reach a string', () => {
    for (const file of files) {
      expect(SYMBOLS.test(readFileSync(file, 'utf8')), file).toBe(false);
    }
  });
});
