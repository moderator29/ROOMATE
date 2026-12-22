/**
 * The founder's follow-up 5: links and keys on the website end in a plain
 * chevron, never an arrow and never a dark disc around one.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ROOT = new URL('.', import.meta.url).pathname;
/* A quoted name is a key on the keyboard, not an icon. */
const BANNED =
  /(?<!['"])\bArrow(?:Right|UpRight|Left|UpLeft|BigRight)\b|CircleArrow|ArrowRightCircle/;

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return files(path);
    return /\.(tsx?|css)$/.test(name) && !name.endsWith('.test.ts') ? [path] : [];
  });
}

describe('the website uses chevrons, not arrows', () => {
  it('has no arrow icon anywhere in the site', () => {
    const offenders = files(ROOT).filter((path) => BANNED.test(readFileSync(path, 'utf8')));
    expect(offenders).toEqual([]);
  });
});
