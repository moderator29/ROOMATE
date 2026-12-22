/**
 * Focus moved in code never scrolls the screen.
 *
 * On 22 December the game slid 120 pixels to the left when focus went to
 * something past the right edge: a browser scrolls a focused element into
 * view, hidden boxes included. So every `.focus()` the kit calls, and every
 * one in the behaviour it borrows for sheets, passes `{ preventScroll: true }`.
 * The fix for a failure here is to add the option, never to list the file.
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const CLIENT = fileURLToPath(new URL('../../apps/client/src', import.meta.url));

/** The kit, and the one borrowed behaviour that moves focus for it. */
const AREAS = ['kit', 'ui/useDismissable.ts'];

function sources(path: string): string[] {
  if (statSync(path).isFile()) return /\.tsx?$/.test(path) ? [path] : [];
  return readdirSync(path).flatMap((name) => sources(join(path, name)));
}

describe('focus moved in code', () => {
  it('never scrolls: every .focus() passes preventScroll', () => {
    const bare: string[] = [];
    for (const file of AREAS.flatMap((area) => sources(join(CLIENT, area)))) {
      if (file.endsWith('.test.ts') || file.endsWith('.test.tsx')) continue;
      readFileSync(file, 'utf8')
        .split('\n')
        .forEach((line, index) => {
          if (!/\.focus\(/.test(line)) return;
          if (/\.focus\(\{\s*preventScroll: true\s*\}\)/.test(line)) return;
          bare.push(`${relative(CLIENT, file)}:${String(index + 1)}`);
        });
    }
    expect(bare).toEqual([]);
  });
});
