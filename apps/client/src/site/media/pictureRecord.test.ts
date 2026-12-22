/**
 * The site shows real pictures of the real game. Every picture it serves is
 * on record as untouched, graded, retouched or a drawing, and nothing newly
 * retouched gets in. The rule itself is at the top of
 * `docs/recommendations/media.md`.
 */

import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import record from './pictureRecord.json';

const MEDIA = fileURLToPath(new URL('../../../public/media/', import.meta.url));
const STATES = ['untouched', 'graded', 'retouched', 'drawing'];

/**
 * Retouched before the rule, each waiting to be shot again. This list only
 * gets shorter: take a name off when its clean picture lands, and never add one.
 */
const AWAITING_A_RESHOOT: readonly string[] = [
  'stills/airport',
  'stills/airport-tall',
  'stills/coast',
  'stills/coast-tall',
  'stills/lampside',
  'stills/lampside-tall',
  'landing/facade-wide',
  'landing/facade-tall',
  'landing/wall-night',
  'landing/window-frame',
  'landing/news-bosslady',
  'landing/news-upright',
  'landing/news-upright-tall',
  'landing/cast',
  'landing/bowl',
];

/** What was done on the set of a picture dressed for the camera. Every line of it is filled in. */
const STAGING = ['sky', 'setPieces', 'placed', 'posed', 'leftOut', 'lamps', 'grade'];

const kept = new Map<string, readonly unknown[]>(Object.entries(record));

/** `stills/flat-960.avif` is the picture `stills/flat`. */
function pictures(): string[] {
  const files = readdirSync(MEDIA, { recursive: true, encoding: 'utf8' });
  const names = files
    .filter((file) => /\.(webp|avif|jpe?g|png|mp4|webm)$/.test(file))
    .map((file) => file.replaceAll('\\', '/').replace(/(-\d+)?\.\w+$/, ''));
  return [...new Set(names)];
}

/** A picture is on record by its own name, or by its folder's. */
function entryFor(name: string): string | undefined {
  if (kept.has(name)) return name;
  const folder = name.slice(0, name.lastIndexOf('/'));
  return kept.has(folder) ? folder : undefined;
}

describe('the pictures the site serves', () => {
  it('are all on record', () => {
    expect(pictures().filter((name) => entryFor(name) === undefined)).toEqual([]);
  });

  it('are on record only while they are there', () => {
    const used = new Set(pictures().map(entryFor));
    expect([...kept.keys()].filter((name) => !used.has(name))).toEqual([]);
  });

  it('say what was done to them', () => {
    const odd = [...kept].filter(
      ([, [state, note]]) => !STATES.includes(String(state)) || (state === 'retouched' && !note),
    );
    expect(odd).toEqual([]);
  });

  it('own up to everything done on the set of a hero', () => {
    const heroes = [...kept].filter(([name]) => name.startsWith('landing/hero-'));
    expect(heroes.length).toBeGreaterThan(0);
    for (const [name, [, said, staging]] of heroes) {
      expect(said, name).toMatch(/^The running game's winter street, dressed and lit/);
      expect(Object.keys(staging ?? {}), name).toEqual(STAGING);
      expect(
        Object.values(staging ?? {}).filter((told) => String(told).length === 0),
        name,
      ).toEqual([]);
    }
  });

  it('are never retouched, but for the ones waiting for a new shoot', () => {
    const retouched = [...kept].filter(([, [state]]) => state === 'retouched').map(([n]) => n);
    expect(retouched.sort()).toEqual([...AWAITING_A_RESHOOT].sort());
  });
});
