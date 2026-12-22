/**
 * No package exports a value that nothing uses.
 *
 * The audit of 22 December 2026 (`docs/audit/SLOP-AUDIT.md`) found about
 * three hundred values exported from `packages/content`, `packages/sim` and
 * `packages/shared` that no source file reads: tables and helpers written for
 * a feature that never arrived, some kept alive only by their own test.
 *
 * A value passes when some file other than its own, and other than a test or
 * a package index, names it, or when its own file uses it again after
 * declaring it. Everything that failed on the day of the audit is listed in
 * `exports.allow.json`. That list only shrinks:
 *
 *  - a new unused export fails this test: use it, or do not export it;
 *  - a listed name that has since been used or deleted fails too, until its
 *    line is taken out of the list.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const REPO = fileURLToPath(new URL('../..', import.meta.url));
const ALLOW_FILE = fileURLToPath(new URL('./exports.allow.json', import.meta.url));

/** Where a use may come from. */
const READERS = ['apps', 'packages', 'tools', 'tests', 'api'];
/** Whose exports are checked. */
const CHECKED = ['packages/content/src/', 'packages/sim/src/', 'packages/shared/src/'];

const SKIP = new Set(['node_modules', 'dist', 'coverage', 'test-results', 'playwright-report']);

function sources(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    if (SKIP.has(entry) || entry.startsWith('.')) continue;
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) sources(full, out);
    else if (/\.(?:ts|tsx|mts)$/.test(entry) && !entry.endsWith('.d.ts')) out.push(full);
  }
  return out;
}

const isTest = (path: string): boolean => /\.(?:test|spec|testkit)\.tsx?$/.test(path);
const isIndex = (path: string): boolean => path.endsWith('/index.ts');

interface Source {
  readonly path: string;
  readonly text: string;
}

const FILES: readonly Source[] = READERS.flatMap((root) => sources(join(REPO, root))).map(
  (full) => ({
    path: relative(REPO, full).replaceAll('\\', '/'),
    text: readFileSync(full, 'utf8'),
  }),
);

/** Every identifier, to the non-test, non-index files that mention it. */
function readers(): Map<string, Set<string>> {
  const index = new Map<string, Set<string>>();
  for (const file of FILES) {
    if (isTest(file.path) || isIndex(file.path)) continue;
    for (const word of new Set(file.text.match(/[A-Za-z_$][\w$]*/g) ?? [])) {
      const users = index.get(word);
      if (users === undefined) index.set(word, new Set([file.path]));
      else users.add(file.path);
    }
  }
  return index;
}

function unused(): string[] {
  const index = readers();
  const found: string[] = [];
  for (const file of FILES) {
    if (!CHECKED.some((root) => file.path.startsWith(root))) continue;
    if (isTest(file.path) || isIndex(file.path)) continue;
    const declared = /^export\s+(?:async\s+)?(?:function|const|class|let|enum)\s+(\w+)/gm;
    for (const match of file.text.matchAll(declared)) {
      const name = match[1];
      if (name === undefined) continue;
      const elsewhere = [...(index.get(name) ?? [])].some((path) => path !== file.path);
      const again = (file.text.match(new RegExp(`\\b${name}\\b`, 'g')) ?? []).length > 1;
      if (!elsewhere && !again) found.push(`${file.path}:${name}`);
    }
  }
  return found.sort();
}

const ALLOWED: readonly string[] = (
  JSON.parse(readFileSync(ALLOW_FILE, 'utf8')) as string[]
).slice();

describe('package exports', () => {
  const found = unused();

  it('reads the three packages', () => {
    for (const root of CHECKED) {
      expect(FILES.some((file) => file.path.startsWith(root))).toBe(true);
    }
  });

  it('adds no export that nothing uses', () => {
    const allowed = new Set(ALLOWED);
    const fresh = found.filter((entry) => !allowed.has(entry));
    expect(fresh, `exported and used nowhere:\n${fresh.join('\n')}`).toEqual([]);
  });

  it('keeps the allowlist to what is still unused', () => {
    const still = new Set(found);
    const stale = ALLOWED.filter((entry) => !still.has(entry));
    expect(stale, `take these out of exports.allow.json:\n${stale.join('\n')}`).toEqual([]);
  });
});
