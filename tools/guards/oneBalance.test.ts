/**
 * One figure for the player's Coin, on every screen.
 *
 * Where the server keeps the purse, the device's own balance is not the
 * player's: a screen that reads it shows a second sum. Components read
 * `useBalance()` and nothing else. The stores that still settle on the
 * device read their own purse, and each is on the list in `COIN_PATHS`
 * until it is closed.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const CLIENT = fileURLToPath(new URL('../../apps/client/src', import.meta.url));

/** The device's figure, read straight from the profile or from the Jar's wallet. */
const DEVICE =
  /useProfile\([^)]*\)\s*=>\s*\w+\.coinsMinor|\bprofile\.coinsMinor|useProfile\.getState\(\)\.coinsMinor|\bwallet\.balanceMinor/;

/** Drawn with a purse of their own, never the player's. */
const NOT_THE_PLAYERS: readonly string[] = [
  // A harness and a film set hand it holdings of their own.
  'world/mall/ShopSheet.tsx',
  // The estate's own demonstration purse.
  'world/recs/EstatePanel.tsx',
];

const code = (file: string): string =>
  readFileSync(join(CLIENT, file), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');

const screens = readdirSync(CLIENT, { recursive: true, encoding: 'utf8' })
  .map((file) => file.replaceAll('\\', '/'))
  .filter((file) => file.endsWith('.tsx') && !file.includes('.test.'));

describe('the balance on screen', () => {
  it('is read through useBalance and nowhere else', () => {
    const readers = screens.filter((file) => DEVICE.test(code(file)));
    expect(readers.sort()).toEqual([...NOT_THE_PLAYERS]);
  });

  it('is asked for by somebody, so this guard is awake', () => {
    expect(screens.filter((file) => /\buseBalance\(\)/.test(code(file))).length).toBeGreaterThan(8);
  });
});
