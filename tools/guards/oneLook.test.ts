/**
 * One look, enforced (22 December 2026; `docs/design/SYSTEM.md`).
 *
 * The audit of that day counted what makes a screen read as a generic dark
 * dashboard: letterspaced capitals, glass, gradients. The kit in
 * `apps/client/src/kit/` has no primitive for any of them, so a screen built
 * on it cannot fall back; this guard is for everything not yet moved.
 *
 *  1. The kit itself has none of them, and writes no colour of the older
 *     charcoal interface (`--c-*`).
 *  2. Everywhere else in the client (the public site aside, which is the
 *     landing lane's) the counts only go down. When a screen moves onto the
 *     kit, lower the number here to what the run prints.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const CLIENT = fileURLToPath(new URL('../../apps/client/src', import.meta.url));

function sheets(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'dist') continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) sheets(full, out);
    else if (entry.endsWith('.css')) out.push(full);
  }
  return out;
}

const PATTERNS = {
  /** Capitals set by the stylesheet. */
  uppercase: /text-transform:\s*uppercase/g,
  /** Tracking opened up. Tightening a display line (a negative value) is not this. */
  letterspacing: /letter-spacing:\s*(?![\s-]|0(?:[;\s]|em|px)|normal)/g,
  /** Glass. */
  glass: /backdrop-filter:\s*(?!none)/g,
  gradient: /(?:linear|radial|conic)-gradient\(/g,
} as const;

type Pattern = keyof typeof PATTERNS;

const SOURCES = sheets(CLIENT).map((full) => ({
  path: relative(CLIENT, full).replaceAll('\\', '/'),
  css: readFileSync(full, 'utf8').replace(/\/\*[\s\S]*?\*\//g, ''),
}));

function count(pattern: Pattern, keep: (path: string) => boolean): number {
  return SOURCES.filter((s) => keep(s.path)).reduce(
    (sum, s) => sum + [...s.css.matchAll(PATTERNS[pattern])].length,
    0,
  );
}

const inKit = (path: string): boolean => path.startsWith('kit/');
const legacy = (path: string): boolean => !inKit(path) && !path.startsWith('site/');

/** Counted on 22 December 2026, after the HUD moved onto the kit's tokens. These may fall, never rise. */
const BASELINE: Readonly<Record<Pattern, number>> = {
  uppercase: 47,
  letterspacing: 71,
  glass: 27,
  gradient: 85,
};

describe('one look', () => {
  it('finds the kit and the screens to police', () => {
    expect(SOURCES.filter((s) => inKit(s.path)).length).toBeGreaterThan(10);
    expect(SOURCES.filter((s) => legacy(s.path)).length).toBeGreaterThan(40);
  });

  it.each(Object.keys(PATTERNS) as Pattern[])('the kit has no %s', (pattern) => {
    expect(count(pattern, inKit)).toBe(0);
  });

  it('the kit reads only its own tokens', () => {
    const strays = SOURCES.filter(
      (s) => inKit(s.path) && /var\(--(?:c|t|s|radius|hud)-/.test(s.css),
    );
    expect(strays.map((s) => s.path)).toEqual([]);
  });

  it.each(Object.keys(PATTERNS) as Pattern[])('%s outside the kit only goes down', (pattern) => {
    expect(count(pattern, legacy)).toBeLessThanOrEqual(BASELINE[pattern]);
  });
});
