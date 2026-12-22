import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { INTERIORS } from '@roomate/content';
import { hasPicture, pictureOf } from './pictures.ts';

const PUBLIC = fileURLToPath(new URL('../../../public', import.meta.url));

describe('the pictures of the things around him', () => {
  const things = Object.values(INTERIORS).flatMap((home) =>
    home.objects
      .filter((object) => hasPicture(object.kind))
      .map((object) => ({ id: `${home.id}/${object.id}`, src: pictureOf(home.id, object.id) })),
  );

  it('has one for every thing with something to do: run pnpm object-pictures', () => {
    expect(things.filter(({ src }) => src === null).map(({ id }) => id)).toEqual([]);
  });

  it('has the file for each, and no file nothing shows', () => {
    const shown = new Set(things.flatMap(({ src }) => (src === null ? [] : [src])));
    for (const src of shown) expect(existsSync(`${PUBLIC}${src}`), src).toBe(true);
    const kept = readdirSync(`${PUBLIC}/assets/objects`).map((file) => `/assets/objects/${file}`);
    expect(kept.filter((file) => !shown.has(file))).toEqual([]);
  });

  it('tells two fridges apart', () => {
    expect(pictureOf('flat-3b', 'fridge')).not.toBe(pictureOf('landlord-home', 'fridge'));
  });
});
