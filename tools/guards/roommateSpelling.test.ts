/**
 * "ROOMATE" with one M is the game's name only: the logo, the title and the
 * share card. Every ordinary use in a line a player reads is "roommate" or
 * "roommates" (DECISIONS, 15 December 2026). Package names, storage keys
 * and event names (`@roomate/content`, `roomate.profile.v2`,
 * `roomate:retry`) carry no spaces, so only quoted text with a space in it,
 * the kind a player reads, is checked.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = join(import.meta.dirname, '..', '..');
const DIRS = [join(ROOT, 'packages', 'content', 'src'), join(ROOT, 'apps', 'client', 'src')];

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [path] : [];
  });
}

/** Quoted text with a space in it: a line somebody reads. */
const QUOTED = /'([^'\n]*)'|"([^"\n]*)"|`([^`\n]*)`/g;
/** Not a key: `roomate-clip.webm`, `roomate:retry` and `roomate.profile` are names, not words. */
/* "roomate" and "Roomate" are misspellings; ROOMATE in capitals is the game's own name. */
const MISSPELT = /\b[Rr]oomates?\b(?![-:._])/;

describe('roommate is spelt with two Ms in player lines', () => {
  it('has no "roomate" in any line a player reads', () => {
    const found: string[] = [];
    for (const path of DIRS.flatMap(sources)) {
      const lines = readFileSync(path, 'utf8').split('\n');
      lines.forEach((line, index) => {
        if (/^\s*(\*|\/\/|import\b)/.test(line)) return;
        for (const match of line.matchAll(QUOTED)) {
          const text = match[1] ?? match[2] ?? match[3] ?? '';
          if (/\s/.test(text) && MISSPELT.test(text)) {
            found.push(`${relative(ROOT, path)}:${(index + 1).toString()}`);
          }
        }
      });
    }
    expect(found).toEqual([]);
  });
});
