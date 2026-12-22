/**
 * One easing language, enforced (DECISIONS, 15 December: the motto lives in
 * the frontend and in the flow).
 *
 * "Slow is smooth. Smooth is fast. But living with these raccoons is never
 * smooth!" The interface moves the way the motto reads. Two curves carry it,
 * written once in `styles/identity.css`:
 *
 *   --ease-smooth  every ordinary transition: panels, side sheets, screens
 *   --ease-chaos   comedy beats only, the raccoons breaking the calm
 *
 * Next to them sit the older named curves of the motion scale (`--ease`,
 * `--ease-enter` and the rest), which are tokens too. What this guard stops
 * is a curve written out by hand inside a component, because a hand-written
 * curve is how one sheet ends up moving differently from the next:
 *
 *  1. No `cubic-bezier()` or `linear()` curve outside the token sheets.
 *  2. No keyword curve (`ease`, `ease-in`, `ease-out`, `ease-in-out`) in a
 *     component's transition or animation. `linear` and `steps()` stay
 *     legal: a spinner or a draining bar is not an ease.
 *  3. The surfaces every player crosses all the time (the screen change,
 *     the side sheet, the modal, the screen sheet) move on the smooth curve.
 *  4. The chaos curve stays in the comedy. A menu that bounces is a menu
 *     that has stopped being calm, and the joke only works against calm.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const REPO = fileURLToPath(new URL('../..', import.meta.url));
const CLIENT = join(REPO, 'apps/client/src');

/** Where a curve may be written out: the token sheets and the two motion seams. */
const CURVE_SHEETS = new Set([
  'styles/tokens.css',
  'styles/system.css',
  'styles/identity.css',
  'shell/motion.css',
  'screens/lifekit/motion.css',
]);

/**
 * Development harnesses and tools that never reach a player: the dev/ tools
 * (the Asset Gallery), the per-place harness pages and the perf overlay.
 */
const HARNESS =
  /^dev\/|\/harness\/|\/harness\.css$|^world\/preview\/preview\.css$|^perf\/debug\.css$/;

/** Where the chaos curve is allowed: the comedy layer and the motto's own pieces. */
const CHAOS_HOMES = /^(?:comedy|motto)\//;

function walk(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'dist') continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (/\.(css|ts|tsx)$/.test(entry) && !/\.test\.tsx?$/.test(entry)) out.push(full);
  }
  return out;
}

interface Source {
  readonly path: string;
  readonly code: string;
}

/** Comments out, so prose about a curve is not a finding. */
function stripComments(text: string, css: boolean): string {
  const blocks = text.replace(/\/\*[\s\S]*?\*\//g, '');
  return css ? blocks : blocks.replace(/^\s*\/\/.*$/gm, '');
}

const SOURCES: readonly Source[] = walk(CLIENT).map((full) => {
  const path = relative(CLIENT, full).replaceAll('\\', '/');
  return { path, code: stripComments(readFileSync(full, 'utf8'), path.endsWith('.css')) };
});

const policed = (source: Source): boolean =>
  !CURVE_SHEETS.has(source.path) && !HARNESS.test(source.path);

/** `var(...)`, with one level of nested fallback, taken out of a value. */
function withoutVars(value: string): string {
  return value.replace(/var\((?:[^()]|\([^()]*\))*\)/g, ' ');
}

const KEYWORD = /(?:^|[\s,])(ease|ease-in|ease-out|ease-in-out)(?=[\s,]|$)/;

describe('one easing language', () => {
  it('finds the client to police', () => {
    expect(SOURCES.filter((s) => s.path.endsWith('.css')).length).toBeGreaterThan(40);
  });

  it('writes no curve by hand outside the token sheets', () => {
    const found = SOURCES.filter(policed)
      .filter((s) => /\bcubic-bezier\(|(?<![\w-])linear\(/.test(s.code))
      .map((s) => s.path);
    expect(found).toEqual([]);
  });

  it('uses no keyword curve in a component transition or animation', () => {
    const found: string[] = [];
    for (const source of SOURCES.filter((s) => policed(s) && s.path.endsWith('.css'))) {
      const declarations = source.code.matchAll(
        /(?:transition|animation)(?:-timing-function)?\s*:\s*([^;}]+)[;}]/g,
      );
      for (const declaration of declarations) {
        const value = withoutVars(declaration[1] ?? '');
        const hit = KEYWORD.exec(value);
        if (hit !== null) found.push(`${source.path}: ${hit[1] ?? ''}`);
      }
    }
    expect(found).toEqual([]);
  });

  it('defines the motto curves once, in the identity sheet', () => {
    for (const token of [
      '--ease-smooth:',
      '--ease-chaos:',
      '--motion-smooth:',
      '--motion-chaos:',
    ]) {
      const homes = SOURCES.filter((s) => s.code.includes(token)).map((s) => s.path);
      expect(homes).toEqual(['styles/identity.css']);
    }
  });

  it.each([
    'app/Router.module.css',
    'ui/Sheet.module.css',
    'ui/Modal.module.css',
    'shell/ScreenSheet.module.css',
  ])('%s moves on the smooth curve', (sheet) => {
    const source = SOURCES.find((s) => s.path === sheet);
    expect(source?.code ?? '').toContain('var(--ease-smooth)');
    const others = [...(source?.code ?? '').matchAll(/var\(--ease(?:-[\w]+)?\)/g)]
      .map((m) => m[0])
      .filter((curve) => curve !== 'var(--ease-smooth)');
    expect(others).toEqual([]);
  });

  it('keeps the chaos curve inside the comedy', () => {
    const found = SOURCES.filter((s) => s.code.includes('var(--ease-chaos)'))
      .map((s) => s.path)
      .filter((path) => !CHAOS_HOMES.test(path));
    expect(found).toEqual([]);
  });
});
