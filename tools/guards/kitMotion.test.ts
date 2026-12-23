/**
 * The kit speaks one motion and surface language, and it is the tokens'.
 *
 * Ruling of 22 December: the `--rm-*` names are the one set, shared with the
 * HUD. A key answers in `press`; a panel comes in over `enter` and goes out
 * over `exit`, and out is always quicker than in; a full-height sheet may
 * take the longer `-tall` pair, in at most 360 ms and out at most 240. With
 * less motion asked for, nothing travels: every duration that moves a thing
 * drops to 80 ms or less.
 *
 * So no kit stylesheet may write a time, a curve or a surface colour of its
 * own. The fix for a failure here is a token, never an entry in a list.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const CLIENT = fileURLToPath(new URL('../../apps/client/src', import.meta.url));
const KIT = join(CLIENT, 'kit');
const SYSTEM = readFileSync(join(CLIENT, 'styles/system.css'), 'utf8');

const bare = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, '');

/** Times and curves written out in a stylesheet instead of read from a token. */
export function strayMotion(css: string): string[] {
  const found: string[] = [];
  for (const [, property = '', value = ''] of bare(css).matchAll(
    /(animation[\w-]*|transition[\w-]*)\s*:\s*([^;}]+)/g,
  )) {
    const own = value.replace(/var\([^)]*\)/g, '');
    if (/(^|[\s,(])\d*\.?\d+m?s\b/.test(own) || /cubic-bezier\(|steps\(|linear\(/.test(own)) {
      found.push(`${property}: ${value.trim().replace(/\s+/g, ' ')}`);
    }
  }
  return found;
}

/** Surfaces painted in a colour of the stylesheet's own. */
export function straySurfaces(css: string): string[] {
  const found: string[] = [];
  for (const [, value = ''] of bare(css).matchAll(/background(?:-color)?\s*:\s*([^;}]+)/g)) {
    const own = value.replace(/var\(--rm-[^)]*\)/g, '').trim();
    if (/#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|oklch\(|color-mix\(|var\(--(?!rm-)/i.test(own)) {
      found.push(`background: ${value.trim().replace(/\s+/g, ' ')}`);
    }
  }
  return found;
}

function sheets(): { name: string; css: string }[] {
  return readdirSync(KIT, { recursive: true, encoding: 'utf8' })
    .filter((name) => name.endsWith('.css'))
    .map((name) => ({ name, css: readFileSync(join(KIT, name), 'utf8') }));
}

/** One block's `--rm-dur-*` values, in milliseconds. */
function durations(block: string): Map<string, number> {
  const found = new Map<string, number>();
  for (const [, name = '', value = '0'] of block.matchAll(/--rm-dur-([\w-]+):\s*(\d+)ms/g)) {
    found.set(name, Number(value));
  }
  return found;
}

function blockAfter(marker: string): string {
  const from = SYSTEM.indexOf(marker);
  if (from < 0) throw new Error(`system.css has no ${marker}`);
  let depth = 0;
  for (let at = SYSTEM.indexOf('{', from); at < SYSTEM.length; at += 1) {
    if (SYSTEM[at] === '{') depth += 1;
    if (SYSTEM[at] === '}') depth -= 1;
    if (depth === 0) return SYSTEM.slice(from, at + 1);
  }
  throw new Error(`${marker} never closes`);
}

describe('the kit and the one motion language', () => {
  it('knows a stray time, curve or colour when it sees one', () => {
    expect(strayMotion('.a { animation: rise 200ms ease both; }')).toHaveLength(1);
    expect(strayMotion('.a { transition: opacity 0.2s; }')).toHaveLength(1);
    expect(
      strayMotion('.a { animation: rise var(--rm-dur-enter) cubic-bezier(0, 0, 1, 1); }'),
    ).toHaveLength(1);
    expect(
      strayMotion('.a { animation: rise var(--rm-dur-enter) var(--rm-ease-out) both; }'),
    ).toEqual([]);
    expect(straySurfaces('.a { background: #123456; }')).toHaveLength(1);
    expect(straySurfaces('.a { background: var(--hud-lift); }')).toHaveLength(1);
    expect(straySurfaces('.a { background: var(--rm-surface-raised); }')).toEqual([]);
  });

  it('writes no time or curve of its own', () => {
    const stray = sheets().flatMap(({ name, css }) =>
      strayMotion(css).map((line) => `${name}: ${line}`),
    );
    expect(stray).toEqual([]);
  });

  it('paints no surface in a colour of its own', () => {
    const stray = sheets().flatMap(({ name, css }) =>
      straySurfaces(css).map((line) => `${name}: ${line}`),
    );
    expect(stray).toEqual([]);
  });

  it('goes out quicker than it comes in', () => {
    const root = durations(blockAfter(':root {'));
    const ms = (name: string): number => {
      const value = root.get(name);
      if (value === undefined) throw new Error(`--rm-dur-${name} is not defined`);
      return value;
    };
    expect(ms('exit')).toBeLessThan(ms('enter'));
    expect(ms('exit-tall')).toBeLessThan(ms('enter-tall'));
    expect(ms('enter-tall')).toBeLessThanOrEqual(360);
    expect(ms('exit-tall')).toBeLessThanOrEqual(240);
    expect(ms('press')).toBeLessThanOrEqual(100);
  });

  it('times its unmounts to the tokens the way out runs on', () => {
    const root = durations(blockAfter(':root {'));
    const exitOf = (file: string): number => {
      const found = /const EXIT_MS = (\d+);/.exec(readFileSync(join(KIT, file), 'utf8'));
      if (found === null) throw new Error(`${file} has no EXIT_MS`);
      return Number(found[1]);
    };
    expect(exitOf('Sheet.tsx')).toBe(root.get('exit-tall'));
    expect(exitOf('Earned.tsx')).toBe(root.get('exit'));
  });

  it('holds still when less motion is asked for', () => {
    const root = durations(blockAfter(':root {'));
    /* A wait must still show it is alive: the spinner and the running bar keep turning. */
    const alive = new Set(['spin', 'run']);
    for (const marker of [
      '@media (prefers-reduced-motion: reduce)',
      "html[data-motion='reduced']",
    ]) {
      const calm = durations(blockAfter(marker));
      for (const name of root.keys()) {
        if (alive.has(name)) continue;
        expect(calm.get(name), `--rm-dur-${name} in ${marker}`).toBeLessThanOrEqual(80);
      }
    }
  });
});
