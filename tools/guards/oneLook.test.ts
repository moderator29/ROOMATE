/**
 * One look, enforced (22 December 2026; `docs/design/SYSTEM.md`).
 *
 * The audit of that day counted what makes a screen read as a generic dark
 * dashboard: letterspaced capitals, glass, gradients. The kit in
 * `apps/client/src/kit/` has no primitive for any of them, so a screen built
 * on it cannot fall back; this guard is for everything not yet moved.
 *
 *  1. The kit itself has none of them, in a stylesheet or in a component,
 *     and reads none of the older charcoal tokens (`--c-*`).
 *  2. Everywhere else in the client (the public site aside, which is the
 *     landing lane's) the counts only go down, folder by folder, so one
 *     removed here cannot pay for one added there. A stylesheet and a
 *     component are both read: an inline `textTransform` or a
 *     `.toUpperCase()` on a label is the same capital letters.
 *
 * When a screen moves onto the kit, run this file: it prints the folder's
 * new numbers when they have fallen, and `oneLook.baseline.json` is lowered
 * to match. Raising a number there is never the fix.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';
import baseline from './oneLook.baseline.json' with { type: 'json' };

const CLIENT = fileURLToPath(new URL('../../apps/client/src', import.meta.url));

function sources(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'dist') continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) sources(full, out);
    else if (/\.(css|tsx?)$/.test(entry) && !/\.test\.tsx?$/.test(entry)) out.push(full);
  }
  return out;
}

/** Each pattern as a stylesheet writes it and as a component writes it. */
export const PATTERNS = {
  /** Capitals set by the code rather than typed. */
  uppercase: {
    css: /text-transform:\s*uppercase/g,
    code: /textTransform:\s*['"]uppercase['"]|\.toUpperCase\(\)/g,
  },
  /** Tracking opened up. Tightening a display line (a negative value) is not this. */
  letterspacing: {
    css: /letter-spacing:\s*(?![\s-]|0(?:[;\s]|em|px)|normal)/g,
    code: /letterSpacing:\s*(?!['"]?-|['"]?0['"]?[,\s}]|['"]normal)/g,
  },
  /** Glass. */
  glass: {
    css: /backdrop-filter:\s*(?!none)/g,
    code: /backdropFilter:\s*(?!['"]none)/g,
  },
  gradient: {
    css: /(?:linear|radial|conic)-gradient\(/g,
    code: /(?:linear|radial|conic)-gradient\(/g,
  },
} as const;

export type Pattern = keyof typeof PATTERNS;
const NAMES = Object.keys(PATTERNS) as Pattern[];

const strip = (text: string, css: boolean): string => {
  const blocks = text.replace(/\/\*[\s\S]*?\*\//g, '');
  return css ? blocks : blocks.replace(/^\s*\/\/.*$/gm, '');
};

/** How often a pattern is written in one file's text. */
export function occurrences(pattern: Pattern, text: string, css: boolean): number {
  return [...strip(text, css).matchAll(PATTERNS[pattern][css ? 'css' : 'code'])].length;
}

/** The top-level folder a file belongs to; a file at the top is its own. */
const folderOf = (path: string): string => path.split('/')[0] ?? path;

type Counts = Record<Pattern, number>;
const zero = (): Counts => ({ uppercase: 0, letterspacing: 0, glass: 0, gradient: 0 });

const found = new Map<string, Counts>();
for (const full of sources(CLIENT)) {
  const path = relative(CLIENT, full).replaceAll('\\', '/');
  const folder = folderOf(path);
  const text = readFileSync(full, 'utf8');
  const counts = found.get(folder) ?? zero();
  for (const name of NAMES) counts[name] += occurrences(name, text, path.endsWith('.css'));
  found.set(folder, counts);
}

/** The landing lane's pages are not the game's interface. */
const OUTSIDE = new Set(['site']);
const allowed: Readonly<Record<string, Partial<Counts>>> = baseline;

describe('one look', () => {
  it('reads a stylesheet and a component alike', () => {
    expect(occurrences('uppercase', '.a { text-transform: uppercase; }', true)).toBe(1);
    expect(occurrences('uppercase', "style={{ textTransform: 'uppercase' }}", false)).toBe(1);
    expect(occurrences('uppercase', 'label.toUpperCase()', false)).toBe(1);
    expect(occurrences('letterspacing', '.a { letter-spacing: 0.08em; }', true)).toBe(1);
    expect(occurrences('letterspacing', '.a { letter-spacing: -0.02em; }', true)).toBe(0);
    expect(occurrences('letterspacing', "style={{ letterSpacing: '0.1em' }}", false)).toBe(1);
    expect(occurrences('glass', '.a { backdrop-filter: blur(8px); }', true)).toBe(1);
    expect(occurrences('glass', "style={{ backdropFilter: 'blur(4px)' }}", false)).toBe(1);
    expect(occurrences('gradient', '/* linear-gradient( */ .a { color: red; }', true)).toBe(0);
  });

  it('finds the kit and the screens to police', () => {
    expect(found.has('kit')).toBe(true);
    expect(found.size).toBeGreaterThan(20);
  });

  it('the kit has none of them', () => {
    expect(found.get('kit')).toEqual(zero());
  });

  it('the kit reads only its own tokens', () => {
    const strays = sources(join(CLIENT, 'kit'))
      .filter((full) => full.endsWith('.css'))
      .filter((full) =>
        /var\(--(?:c|t|s|radius|hud)-/.test(strip(readFileSync(full, 'utf8'), true)),
      )
      .map((full) => relative(CLIENT, full));
    expect(strays).toEqual([]);
  });

  it('nowhere else does any of them rise', () => {
    const risen: string[] = [];
    for (const [folder, counts] of found) {
      if (folder === 'kit' || OUTSIDE.has(folder)) continue;
      for (const name of NAMES) {
        const limit = allowed[folder]?.[name] ?? 0;
        if (counts[name] > limit) {
          risen.push(`${folder}: ${name} ${String(counts[name])}, allowed ${String(limit)}`);
        }
      }
    }
    expect(risen).toEqual([]);
  });

  it('the baseline is lowered when a folder improves', () => {
    const stale: string[] = [];
    for (const [folder, limits] of Object.entries(allowed)) {
      for (const name of NAMES) {
        const limit = limits[name] ?? 0;
        const now = found.get(folder)?.[name] ?? 0;
        if (now < limit)
          stale.push(`${folder}: ${name} is now ${String(now)}, baseline says ${String(limit)}`);
      }
    }
    expect(stale).toEqual([]);
  });
});
