/**
 * One container system, enforced.
 *
 * The founder, 14 December: "the containers the edges the containers the
 * users flows looks and everything entirely". The same surface (a dark
 * plate, a night edge, a rounded corner) had been written out by hand in
 * dozens of stylesheets, in several corners, edge colours and shadows, so
 * two screens side by side never quite matched. `ui/surface.module.css`
 * now holds the family (panel, float, card, row, well, tag, disc, glass)
 * and every other stylesheet composes one of them.
 *
 * This guard fails when a rule outside the kit draws that surface by hand
 * again: a night background, a night edge and a radius in one rule.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const REPO = fileURLToPath(new URL('../..', import.meta.url));
const CLIENT = join(REPO, 'apps/client/src');

/** The kit: the components that own a surface of their own. */
const KIT_DIR = 'apps/client/src/ui/';

/**
 * Plain (non-module) stylesheets cannot `composes`. The multiplayer page's
 * shared sheet is the only one that draws a surface (its failure panel),
 * written to the same tokens as `float`. The join page moved onto the kit
 * (Lane 35, 14 December).
 */
const PLAIN_SHEETS = new Set(['apps/client/src/net/net.css']);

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

const RULE = /([^{}]+)\{([^{}]*)\}/g;
const NIGHT_BG = /background(?:-color)?:\s*var\(--c-night(?:-lift|-deep)?\)/;
const NIGHT_EDGE = /border:\s*[^;]*var\(--c-night-(?:edge|line)\)/;
const RADIUS = /border-radius:/;

/** Every rule in a stylesheet that draws a container surface by hand. */
function handDrawnSurfaces(css: string): string[] {
  const found: string[] = [];
  for (const match of css.matchAll(RULE)) {
    const selector = (match[1] ?? '').trim().split('\n').pop() ?? '';
    const body = match[2] ?? '';
    if (NIGHT_BG.test(body) && NIGHT_EDGE.test(body) && RADIUS.test(body)) {
      found.push(selector.trim());
    }
  }
  return found;
}

describe('the container system', () => {
  it('spots a surface drawn by hand', () => {
    const css = `.row {\n  background: var(--c-night-lift);\n  border: 1px solid var(--c-night-line);\n  border-radius: var(--radius-m);\n}\n`;
    expect(handDrawnSurfaces(css)).toEqual(['.row']);
    expect(
      handDrawnSurfaces(
        `.row {\n  composes: row from './surface.module.css';\n  padding: 4px;\n}\n`,
      ),
    ).toEqual([]);
  });

  it('no stylesheet outside the kit draws a container by hand', () => {
    const offenders: string[] = [];
    for (const file of cssFiles(CLIENT)) {
      const rel = relative(REPO, file).split('\\').join('/');
      if (rel.startsWith(KIT_DIR) || PLAIN_SHEETS.has(rel)) continue;
      for (const selector of handDrawnSurfaces(readFileSync(file, 'utf8'))) {
        offenders.push(`${rel} ${selector}`);
      }
    }
    expect(offenders).toEqual([]);
  });
});
