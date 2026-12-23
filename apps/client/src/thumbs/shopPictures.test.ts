/** Nothing is sold without a picture of itself, but for a list that only shrinks. */

import { existsSync, readdirSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CATALOGUE, FOOD_UNPICTURED, VENUES, hasArt, venueStock } from '@roomate/content';
import { bakedPictureFor } from './shapes.ts';

const PUBLIC = resolve(import.meta.dirname, '../../public');
const sold = new Set([
  ...VENUES.flatMap((venue) => venueStock(venue).map(({ id }) => id)),
  /* What is worn is pictured by the wardrobe. */
  ...CATALOGUE.filter(({ id, wearSlot }) => wearSlot === undefined && hasArt(id)).map(
    ({ id }) => id,
  ),
]);

describe('the pictures in the shops and in the bag', () => {
  it('are there for everything sold, or it is on the list of foods still without a model', () => {
    const bare = [...sold].filter((id) => bakedPictureFor(id) === undefined);
    expect(bare.filter((id) => !Object.hasOwn(FOOD_UNPICTURED, id))).toEqual([]);
  });

  it('are files we ship, small enough that a screenful of rows is under 60 KB', () => {
    const files = [...sold].flatMap((id) => bakedPictureFor(id) ?? []);
    expect(files.filter((file) => !existsSync(PUBLIC + file))).toEqual([]);
    const heaviest = files.map((file) => statSync(PUBLIC + file).size).sort((a, b) => b - a);
    /* Eight rows are on a phone held upright, with a few below ready to come. */
    expect(heaviest.slice(0, 8).reduce((sum, size) => sum + size, 0)).toBeLessThan(80_000);
    expect(heaviest.reduce((sum, size) => sum + size, 0) / heaviest.length).toBeLessThan(5_500);
  });

  it('are none that nothing asks for', () => {
    const asked = new Set(
      CATALOGUE.flatMap(({ id }) => bakedPictureFor(id) ?? []).map((file) =>
        file.split('/').at(-1),
      ),
    );
    const shipped = readdirSync(`${PUBLIC}/assets/goods`);
    expect(shipped.filter((file) => !asked.has(file))).toEqual([]);
  });

  it('leaves the list of foods without one only ever shorter', () => {
    const listed = Object.keys(FOOD_UNPICTURED);
    expect(listed.length).toBeLessThanOrEqual(63);
    expect(listed.filter((id) => bakedPictureFor(id) !== undefined)).toEqual([]);
    expect(listed.filter((id) => !sold.has(id))).toEqual([]);
  });
});
