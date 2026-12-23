/**
 * Every character is a raccoon, and shows his own face. A head drawn in the
 * interface out of circles and triangles read as a cat (23 December): a face
 * is a picture of the model, by `kit/Portrait` or `ui/RaccoonMark`.
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = resolve(import.meta.dirname, '../../apps/client/src');

/** The one drawing kept: what stands in while `RaccoonMark`'s picture loads. */
const STAND_IN = 'ui/FlatRaccoon.tsx';

/** A drawn head gives itself away by its parts, named as its painter sees them. */
const DRAWN_HEAD = /<svg[\s\S]*?(\bears?\b|\bmuzzle\b|\bsnout\b)[\s\S]*?<\/svg>/i;

describe('faces in the interface', () => {
  it('are pictures of the raccoons, never drawn by hand', () => {
    const drawn = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
      .filter((file) => file.endsWith('.tsx') && file !== STAND_IN)
      .filter((file) => DRAWN_HEAD.test(readFileSync(join(SRC, file), 'utf8')));
    expect(drawn).toEqual([]);
  });
});
