/**
 * ROOMATE never echoes another game's names. This is the guard.
 *
 * The founder's standing rule of 2026-12-06, written up in
 * `docs/world/NAMING.md`: the reference screenshots are references for
 * feeling, camera, density and flow. They are not a source of names. A label
 * that appears on a reference and then on ours is a bug, and no comment,
 * doc or commit may name another game as the source of a feature.
 *
 * A rule in a document is a rule somebody forgets at midnight. This test
 * reads every source file and every document in the repository and fails the
 * build, so the rule survives whoever is tired.
 *
 * Three things are checked:
 *
 * 1. **No reference game is named anywhere.** Not in code, not in a comment,
 *    not in a doc. We learn techniques; we do not advertise where we looked.
 * 2. **No label is lifted from a reference screen.** The ones we were shown
 *    are listed below, with what we call it instead.
 * 3. **There is no top-up.** Nothing in ROOMATE costs real money, so no
 *    screen sells coins, and the word may not creep back in.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { extname, join } from 'node:path';
import { describe, expect, it } from 'vitest';

const REPO = fileURLToPath(new URL('../..', import.meta.url));

/** Directories that are not ours to police: builds, dependencies, art. */
const SKIP = new Set([
  'node_modules',
  'dist',
  '.git',
  '.turbo',
  'coverage',
  'test-results',
  'playwright-report',
  'refs',
  'screens',
  'assets',
  // The research notes for future country packs quote real places on
  // purpose; `packages/world`'s own guard keeps them out of the engine.
  'global',
]);

const WATCHED = new Set(['.ts', '.tsx', '.css', '.html', '.md', '.json']);

/**
 * Files whose job is to forbid a word have to name it.
 *
 * This guard and `packages/world`'s country guard are the only two, and both
 * are listed here rather than exempted by a pattern, so a third one cannot
 * appear quietly.
 */
const GUARDS: readonly string[] = [
  fileURLToPath(import.meta.url),
  fileURLToPath(new URL('../../packages/world/src/neutrality.test.ts', import.meta.url)),
];

function filesUnder(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    if (SKIP.has(entry) || entry.startsWith('.')) return [];
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) return filesUnder(path);
    if (GUARDS.includes(path)) return [];
    return WATCHED.has(extname(path)) ? [path] : [];
  });
}

const ALL_FILES = filesUnder(REPO);

/**
 * Every watched file, read once.
 *
 * Each of the checks below needs the whole repository, and reading it per
 * check meant reading 5 MB three times. On 8 December that tipped this test
 * past vitest's 5-second default and it failed on **time**, not on a hit —
 * which is the worst way for a guard to go, because a red guard that is only
 * slow teaches everyone to ignore it. Read once, and give each check a
 * timeout with room for a repository that keeps growing.
 */
const CORPUS: readonly { readonly path: string; readonly text: string }[] = ALL_FILES.map(
  (path) => ({ path: path.slice(REPO.length), text: readFileSync(path, 'utf8') }),
);

/** Long enough that growth never turns a passing guard red again. */
const SWEEP_MS = 30_000;

/** Every game we were shown as a reference, and anything that reads like it. */
const REFERENCE_GAMES: readonly RegExp[] = [
  /lagos\s*life/i,
  /vatarverse/i,
  /\bavatarverse\b/i,
  /the\s*sims\b/i,
  /\bbitlife\b/i,
  /animal\s*crossing/i,
  /stardew/i,
  /\broblox\b/i,
  /\bzepeto\b/i,
  /\bhabbo\b/i,
  /\bimvu\b/i,
  /second\s*life/i,
  /dumpster\s*gang/i,
  /denfaminicogame/i,
  /overcooked/i,
  /untitled\s*goose/i,
  /two\s*point\s*(campus|hospital)/i,
  /grand\s*theft\s*auto/i,
];

/**
 * Labels from the reference screens, and ours instead.
 *
 * Matched as whole words in quoted strings and headings only — a word like
 * `history` is perfectly good in a comment describing a ledger, and banning
 * English would make the guard useless. What is banned is shipping it as a
 * player-facing name.
 */
const LIFTED: readonly { readonly theirs: RegExp; readonly ours: string }[] = [
  { theirs: /top[\s-]?up/i, ours: 'nothing — coins are never sold for real money' },
  { theirs: /wrap\s*the\s*day/i, ours: 'Lights Out' },
  { theirs: /your\s*road/i, ours: 'Mileposts' },
];

describe('we never echo another game', () => {
  it('reads a real part of the repository, so a pass means something', () => {
    // A guard that silently stops finding files always passes.
    expect(ALL_FILES.length).toBeGreaterThan(80);
    expect(ALL_FILES.some((path) => path.endsWith('CLAUDE.md'))).toBe(true);
  });

  it(
    'NAMES NO REFERENCE GAME, ANYWHERE',
    () => {
      const hits: string[] = [];
      for (const { path, text } of CORPUS) {
        for (const pattern of REFERENCE_GAMES) {
          const found = pattern.exec(text);
          if (found !== null) hits.push(`${path}: "${found[0]}"`);
        }
      }
      expect(hits, `another game is named here:\n${hits.join('\n')}`).toEqual([]);
    },
    SWEEP_MS,
  );

  it(
    'SHIPS NO LABEL LIFTED FROM A REFERENCE SCREEN',
    () => {
      const hits: string[] = [];
      /* Built once rather than per file: the same three patterns against 825
         files was most of this check's cost. */
      const quoted = LIFTED.map(({ theirs, ours }) => ({
        pattern: new RegExp(`(['"\`>]|^#+\\s)[^'"\`\\n]{0,40}${theirs.source}`, 'im'),
        ours,
      }));
      for (const { path, text } of CORPUS) {
        for (const { pattern, ours } of quoted) {
          // Only where it would reach a player: a quoted string, a JSX text
          // node, a CSS content value or a Markdown heading.
          const found = pattern.exec(text);
          if (found !== null) hits.push(`${path}: "${found[0].trim()}" — ours is ${ours}`);
        }
      }
      expect(hits, `lifted label:\n${hits.join('\n')}`).toEqual([]);
    },
    SWEEP_MS,
  );

  it(
    'sells no coins for real money',
    () => {
      // Stated three times in the sim's own headers; this is the fourth, and
      // the only one that fails a build.
      const hits = CORPUS.filter(({ path, text }) => {
        if (!path.endsWith('.ts') && !path.endsWith('.tsx')) return false;
        return /\b(iap|inAppPurchase|buyCoins|purchaseCoins|realMoney)\b/i.test(text);
      });
      expect(hits.map(({ path }) => path)).toEqual([]);
    },
    SWEEP_MS,
  );
});

describe('our own lexicon is written down', () => {
  const naming = readFileSync(join(REPO, 'docs/world/NAMING.md'), 'utf8');

  it('names every word we use for money and for the player', () => {
    for (const word of [
      'the Jar',
      'the Stash',
      'the Trail',
      'Papers',
      'Lights Out',
      'Mileposts',
      'the Den',
    ]) {
      expect(naming, `${word} is missing from the lexicon`).toContain(word);
    }
  });

  it('states the rule itself, not only the list', () => {
    expect(naming).toMatch(/not a source of names/i);
  });
});
