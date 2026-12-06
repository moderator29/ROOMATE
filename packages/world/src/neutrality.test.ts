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

const ROOTS = [
  fileURLToPath(new URL('.', import.meta.url)),
  fileURLToPath(new URL('../../content/src/city', import.meta.url)),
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

describe('the world engine is country-neutral', () => {
  const files = ROOTS.flatMap(filesUnder).filter((path) => !path.endsWith('neutrality.test.ts'));

  it('reads every file it is guarding', () => {
    expect(files.length).toBeGreaterThan(8);
  });

  it('names no real country, city or landmark', () => {
    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      for (const word of FORBIDDEN) {
        expect(text.toLowerCase().includes(word.toLowerCase()), `${file}: ${word}`).toBe(false);
      }
    }
  });

  it('lets no currency symbol reach a string', () => {
    for (const file of files) {
      expect(SYMBOLS.test(readFileSync(file, 'utf8')), file).toBe(false);
    }
  });
});
