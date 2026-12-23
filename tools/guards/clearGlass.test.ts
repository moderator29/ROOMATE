/**
 * He is never seen through milky glass. A pane a public place draws itself is
 * a `Pane`, which is clear by what it is and not by where he stands.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PANE } from '../../apps/client/src/world/commerce/paneLook.ts';

const WORLD = resolve(import.meta.dirname, '../../apps/client/src/world');
/** Where a public room draws parts of its own that he can walk behind. */
const PLACES = ['commerce', 'hospital', 'leisure', 'rooms'];
const GLASS = /<meshStandardMaterial[^>]*\btransparent\b/;
/** The pane itself, and the water grid's jets, which are water. */
const KNOWN = ['commerce/Pane.tsx', 'commerce/PlazaParts.tsx'];

describe('glass he can stand behind', () => {
  it('is clear', () => {
    expect(PANE.opacity).toBeLessThanOrEqual(0.12);
  });

  it('is that one clear pane in every public place that draws its own', () => {
    const others = PLACES.flatMap((place) =>
      readdirSync(join(WORLD, place), { recursive: true, encoding: 'utf8' })
        .filter((file) => file.endsWith('.tsx') && !file.includes('harness'))
        .filter((file) => GLASS.test(readFileSync(join(WORLD, place, file), 'utf8')))
        .map((file) => `${place}/${file}`),
    );
    expect(others.sort()).toEqual(KNOWN);
  });
});
