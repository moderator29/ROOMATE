/**
 * No money switch can be on while a path still pays on the device.
 *
 * `COIN_PATHS` lists every way Coin moves. This holds the list to the
 * client's own code: a file that moves coins by itself must be on it, and a
 * path is closed only when no such file is left. `moneySwitches` then keeps
 * a live server from turning a switch on while any path is open, and the
 * last test here holds the server to asking it.
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { COIN_PATHS } from '../../packages/shared/src/index.ts';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const CLIENT = join(ROOT, 'apps/client/src');

/** What moves coins on the device: the purse itself, the Jar over it, and the tills over that. */
const MOVES =
  /\baddCoins\(|\bsettleTill\(|\bspendThroughJar\(|\blandTill\(|\btransferOnce\(|\.earnOnce\(|(?:useJar\s*\.getState\(\)|\bjar)\s*\.(?:earn|spend)\(/;

/** The plumbing every path goes through. It moves what it is told to. */
const PLUMBING = ['state/profile.ts', 'state/jar.ts', 'state/spendThroughJar.ts'];

/** Files that move coins only after the server has been given its say, and the test that proves it. */
const ASKS_FIRST: Readonly<Record<string, string>> = {
  'state/earn.ts': 'tools/net/oneShiftWage.test.ts',
  'state/dayRecap.ts': 'tools/net/oneChoreWage.test.ts',
};

/** `state/jar.ts` is plumbing and also a path of its own: Coin to a housemate the game plays. */
const PLUMBING_WITH_A_PATH = new Set(['state/jar.ts']);

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.tsx?$/.test(name) && !/\.(test|spec)\.tsx?$/.test(name) ? [path] : [];
  });
}

/** Without comments, and without the lines that only declare or import a mover. */
const code = (path: string): string =>
  readFileSync(path, 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');

const movers = sources(CLIENT)
  .filter((path) => MOVES.test(code(path)))
  .map((path) => relative(CLIENT, path));

const listed = new Set(COIN_PATHS.flatMap((path) => path.onDevice));

describe('every way Coin moves is on the list', () => {
  it('has a path for every file that moves coins by itself', () => {
    const unlisted = movers.filter(
      (file) => !listed.has(file) && !PLUMBING.includes(file) && !(file in ASKS_FIRST),
    );
    expect(unlisted, 'add these to COIN_PATHS, or send them through state/earn.ts').toEqual([]);
  });

  it('lists no file that has stopped moving them: close the path', () => {
    const stale = [...listed].filter(
      (file) => !movers.includes(file) && !PLUMBING_WITH_A_PATH.has(file),
    );
    expect(stale).toEqual([]);
  });

  it('has a test for each file that asks the server first', () => {
    for (const [file, proof] of Object.entries(ASKS_FIRST)) {
      expect(movers, file).toContain(file);
      expect(statSync(join(ROOT, proof)).isFile(), proof).toBe(true);
    }
  });
});

describe('the server', () => {
  it('reads its money switches in one place, the one that knows the list', () => {
    const readers = sources(join(ROOT, 'apps/server/src'))
      .filter((path) => /PURSE_(CLAIM_OPEN|SERVER_\w+|SEND_COIN)'/.test(code(path)))
      .map((path) => relative(ROOT, path));
    expect(readers).toEqual(['apps/server/src/purse/moneySwitches.ts']);
    expect(code(join(ROOT, 'apps/server/src/index.ts'))).toContain(
      'moneySwitches(process.env, ORIGINS.production)',
    );
  });
});
