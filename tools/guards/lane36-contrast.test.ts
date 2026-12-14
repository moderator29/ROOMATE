/**
 * Readable text on the dark base, in the life and travel screens.
 *
 * The interface went neutral on 14 December: near-black surfaces. Tokens
 * that were made for type on a cream card (`--c-ink-soft`) or for hairlines
 * (`--c-night-edge`, `--c-night-line`) read at about 2:1 when a stylesheet
 * uses them as a text colour on that base, which is what the critique found
 * on "Put it down" (docs/research/2026-12-14-critique-lane36-lane25.md).
 * Secondary text is `--c-cream-soft` (7.8:1). This fails the build if one of
 * Lane 36's stylesheets writes a text colour from the low-contrast set.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const REPO = fileURLToPath(new URL('../..', import.meta.url));
const CLIENT = join(REPO, 'apps/client/src');

/** Lane 36's stylesheets: the life screens, the places, and their parts. */
const AREAS = [
  'screens/lifekit',
  'screens/work',
  'screens/larder',
  'screens/life',
  'screens/transit',
  'screens/yard',
  'screens/parts',
  'thumbs',
  'world/venue',
  'world/building',
  'world/place',
  'world/hospital',
];
const FILES = [
  'screens/JarScreen.module.css',
  'screens/TrailScreen.module.css',
  'screens/StashScreen.module.css',
  'screens/PapersScreen.module.css',
  'screens/SendScreen.module.css',
  'screens/FriendsScreen.module.css',
  'screens/LeaderboardScreen.module.css',
  'screens/EventsScreen.module.css',
  'screens/PlaceScreen.module.css',
];

/** A text colour taken from a token that is not for text on a dark surface. */
const FAINT_TEXT = /(?:^|[;{\s])color:\s*var\(--c-(?:ink-soft|night-edge|night-line)\)/m;

function sheets(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) sheets(full, out);
    else if (entry.endsWith('.css')) out.push(full);
  }
  return out;
}

describe('Lane 36 text contrast', () => {
  const all = [
    ...AREAS.flatMap((area) => sheets(join(CLIENT, area))),
    ...FILES.map((file) => join(CLIENT, file)),
  ];

  it('finds the stylesheets to check', () => {
    expect(all.length).toBeGreaterThan(15);
  });

  it('never sets text in a hairline or cream-card token', () => {
    const faint = all.filter((file) => FAINT_TEXT.test(readFileSync(file, 'utf8')));
    expect(faint.map((file) => relative(REPO, file))).toEqual([]);
  });
});
