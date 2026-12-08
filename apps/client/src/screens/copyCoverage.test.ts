/**
 * Every word a player reads comes out of the copy table.
 *
 * ROOMATE launches globally, so a sentence typed into a screen is a screen
 * that cannot be translated. The holes are rarely whole sentences, though —
 * they are the small ones: an `aria-label` nobody looks at, a number with a
 * percent sign stuck on the end, a list joined with a comma. This reads the
 * screens themselves and fails on each kind.
 *
 * It is a source scan, not a type: a reviewer can see what it forbids, and
 * a new screen is covered the moment it is written.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const HERE = fileURLToPath(new URL('.', import.meta.url));
/*
 * Every folder of the client that draws something a player reads, except
 * `ui/`, the shared kit, which is covered by its own pass. `overlay/` and
 * `perf/` hold `.ts` as well as `.tsx`, so both extensions are read: a
 * locale named in a plain module is the same bug as one named in a screen.
 */
const ROOTS = [
  HERE,
  join(HERE, 'parts'),
  join(HERE, '..', 'game'),
  join(HERE, '..', 'hud'),
  join(HERE, '..', 'net'),
  join(HERE, '..', 'overlay'),
  join(HERE, '..', 'perf'),
];

function sources(): readonly { readonly name: string; readonly text: string }[] {
  const out: { name: string; text: string }[] = [];
  for (const root of ROOTS) {
    for (const file of readdirSync(root)) {
      if (!file.endsWith('.tsx') && !file.endsWith('.ts')) continue;
      if (file.endsWith('.test.ts') || file.endsWith('.test.tsx')) continue;
      out.push({ name: file, text: readFileSync(join(root, file), 'utf8') });
    }
  }
  return out;
}

/** Lines with the comment stripped, so prose in a comment is not a finding. */
function codeLines(text: string): readonly { readonly n: number; readonly line: string }[] {
  return text
    .split('\n')
    .map((line, index) => ({ n: index + 1, line }))
    .filter((entry) => !/^\s*(\/\/|\/\*|\*)/.test(entry.line));
}

function findings(pattern: RegExp): readonly string[] {
  const out: string[] = [];
  for (const file of sources()) {
    for (const entry of codeLines(file.text)) {
      if (pattern.test(entry.line))
        out.push(`${file.name}:${String(entry.n)} ${entry.line.trim()}`);
    }
  }
  return out;
}

describe('player-facing copy', () => {
  it('has no sentence typed into a screen', () => {
    // An attribute a screen reader or a tooltip shows, with words in it.
    expect(findings(/(aria-label|placeholder|title|alt)="[^"]*[A-Za-z][^"]*"/)).toEqual([]);
  });

  it('never sticks a percent sign onto a number', () => {
    // `${value}%` is English punctuation. `formatPercent` is the way.
    // A CSS width is not a sentence, so a `style={{ ... }}` line is not one.
    //
    // The brace is matched without its dollar, so the JSX form counts too:
    // `<span>{percent}%</span>` on the boot screen was the same bug written
    // another way, and the old pattern walked straight past it.
    expect(findings(/\{[^{}]+\}%/).filter((hit) => !hit.includes('style='))).toEqual([]);
  });

  it('never joins a list with a comma by hand', () => {
    // The last separator is a word in most languages. `formatList` knows.
    expect(findings(/\.join\(', '\)/)).toEqual([]);
  });

  it('never names a locale at the point of use', () => {
    // One locale, in `packages/content/src/numbers.ts`, and nowhere else.
    expect(findings(/toLocaleString\(|new Intl\./)).toEqual([]);
  });
});
