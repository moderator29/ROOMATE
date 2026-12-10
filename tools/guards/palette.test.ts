/**
 * One interface language, enforced.
 *
 * CLAUDE.md section 6: one type scale, one spacing scale and one colour
 * palette, defined once as tokens and used everywhere. The front end had
 * drifted a long way from that. Two things had gone wrong, and this guard
 * exists so neither can come back.
 *
 * 1. **The palette swapped underneath the player.** A stylesheet rewrote
 *    every colour token on the in-game hour, so the Jar was indigo and Work
 *    was olive and the game read as two different products. One palette now,
 *    the one on the ROOMATE concept boards, and the sun belongs to the 3D
 *    scene rather than to the chrome.
 * 2. **Colours were written as raw hexes inside components.** Fifty-four
 *    stylesheets carried roughly two hundred literal values, which is how
 *    the bottom bar stayed indigo on a screen that had gone green: a token
 *    swap cannot move a value that was never a token.
 *
 * So: no colour literal in a component stylesheet. Alpha shades of black and
 * white are allowed, because a scrim is a shadow rather than a colour, and
 * `rgb(... / x%)` over the ink is allowed for the same reason. Everything
 * with a hue in it comes from `styles/tokens.css`.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const REPO = fileURLToPath(new URL('../..', import.meta.url));
const CLIENT = join(REPO, 'apps/client/src');

/** Where the palette itself is allowed to be written out in full. */
const TOKEN_FILES = new Set([
  'apps/client/src/styles/tokens.css',
  'apps/client/src/styles/accessibility.css',
]);

/**
 * Standalone development harnesses. They are not screens a player reaches
 * and they do not import the token sheet, so a colour in them is the whole
 * stylesheet rather than a leak into the game.
 */
const HARNESSES = new Set([
  'apps/client/src/world/preview/preview.css',
  'apps/client/src/world/transit/harness.css',
  'apps/client/src/perf/debug.css',
]);

const SKIP_DIRS = new Set(['node_modules', 'dist']);

function cssFiles(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) cssFiles(full, out);
    else if (entry.endsWith('.css')) out.push(full);
  }
  return out;
}

/** A hex colour of three, four, six or eight digits. */
const HEX = /#[0-9a-f]{3,8}\b/gi;
/** `rgb()` or `hsl()` with numbers in it, in either notation. */
const FUNC = /\b(?:rgba?|hsla?)\(\s*[\d.]+[\s,]/gi;

/** Whether an `rgb()` call is a shade of black or white rather than a hue. */
function greyscale(call: string): boolean {
  const inside = call.slice(call.indexOf('(') + 1);
  const parts = inside.split('/')[0]?.trim().split(/[\s,]+/) ?? [];
  if (parts.length < 3) return false;
  const [r, g, b] = parts.map((n) => Number(n));
  if (r === undefined || g === undefined || b === undefined) return false;
  if (!Number.isFinite(r) || !Number.isFinite(g) || !Number.isFinite(b)) return false;
  /*
   * The ink and the shadow under it are the two near-blacks this game is
   * built on, and both are written with alpha in dozens of shadows. They
   * are depth, not identity: the same shadow falls in every palette.
   */
  const near = (a: number, b2: number, c: number): boolean =>
    Math.abs(r - a) <= 2 && Math.abs(g - b2) <= 2 && Math.abs(b - c) <= 2;
  return (r === g && g === b) || near(18, 14, 38) || near(10, 7, 24) || near(12, 9, 26);
}

/** Every colour call in a stylesheet that is not greyscale or a token. */
function offences(source: string): readonly string[] {
  const found: string[] = [];
  for (const match of source.matchAll(HEX)) found.push(match[0]);
  for (const match of source.matchAll(FUNC)) {
    const start = match.index;
    const end = source.indexOf(')', start);
    const call = source.slice(start, end === -1 ? start + 40 : end + 1);
    if (!greyscale(call)) found.push(call);
  }
  return found;
}

describe('one palette', () => {
  const files = cssFiles(CLIENT).map((full) => ({
    path: relative(REPO, full).replaceAll('\\', '/'),
    source: readFileSync(full, 'utf8'),
  }));

  it('finds the stylesheets to police', () => {
    expect(files.length).toBeGreaterThan(40);
  });

  it('writes no colour of its own inside a component', () => {
    const broken = files
      .filter((file) => !TOKEN_FILES.has(file.path) && !HARNESSES.has(file.path))
      .map((file) => ({ path: file.path, found: offences(file.source) }))
      .filter((file) => file.found.length > 0)
      .map((file) => `${file.path}: ${file.found.join(', ')}`);
    expect(broken).toEqual([]);
  });

  it('keeps no stylesheet that repaints the tokens on the hour', () => {
    const swapping = files.filter((file) => /html\[data-theme/.test(file.source));
    expect(swapping.map((file) => file.path)).toEqual([]);
  });
});
