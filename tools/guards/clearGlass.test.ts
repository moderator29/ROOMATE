/**
 * He is never seen through milky glass. A pane a public place draws itself is
 * a `ClearGlass`, which goes like a wall while it is between the lens and
 * him; panes of the interior kit go with their wall or their piece already.
 */

import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const WORLD = resolve(import.meta.dirname, '../../apps/client/src/world');
/** Where a public room draws parts of its own that he can walk behind. */
const PLACES = ['commerce', 'hospital', 'leisure', 'rooms'];
const PANE = /<meshStandardMaterial[^>]*\btransparent\b/;
/** The water grid's jets: light, and not a pane. */
const JETS = ['commerce/PlazaParts.tsx'];

describe('glass he can stand behind', () => {
  it('clears for the lens in every public place that draws its own', () => {
    const milky = PLACES.flatMap((place) =>
      readdirSync(join(WORLD, place), { recursive: true, encoding: 'utf8' })
        .filter((file) => file.endsWith('.tsx') && !file.includes('harness'))
        .filter((file) => PANE.test(readFileSync(join(WORLD, place, file), 'utf8')))
        .map((file) => `${place}/${file}`),
    );
    expect(milky).toEqual(JETS);
  });
});
