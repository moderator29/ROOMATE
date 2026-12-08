/**
 * The stills have to be real, present and right.
 *
 * A picture is the one field of a listing nothing else can stand in for, so
 * these are the three ways it could go wrong: a kind goes on sale with no
 * picture, a picture is left behind for a kind that no longer sells, or a
 * kind is repainted in the content tables and its picture is now of a
 * vehicle in last week's colour.
 */

import { existsSync, readdirSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { VEHICLES_FOR_SALE } from '@roomate/sim';
import { SHOWROOM_PAINT, previewSrc } from './previews.ts';

const DIR = new URL('../../../public/vehicles/', import.meta.url).pathname;

describe('showroom stills', () => {
  it('has one for every vehicle on sale', () => {
    for (const kind of VEHICLES_FOR_SALE) {
      expect(existsSync(`${DIR}${kind.id}.png`), `missing still for ${kind.id}`).toBe(true);
    }
  });

  it('keeps none for a vehicle that is not on sale', () => {
    const sold = new Set(VEHICLES_FOR_SALE.map((kind) => kind.id as string));
    for (const file of readdirSync(DIR)) {
      expect(sold.has(file.replace(/\.png$/, '')), `${file} is not on sale`).toBe(true);
    }
  });

  it('photographs each one in the paint it arrives in', () => {
    for (const kind of VEHICLES_FOR_SALE) {
      expect(SHOWROOM_PAINT[kind.id], `paint for ${kind.id}`).toBe(kind.colours[0]);
    }
  });

  it('names no paint for a vehicle that is not on sale', () => {
    const sold = new Set(VEHICLES_FOR_SALE.map((kind) => kind.id as string));
    for (const id of Object.keys(SHOWROOM_PAINT)) expect(sold.has(id)).toBe(true);
  });

  it('serves them from one place, small enough to be lazy', () => {
    for (const kind of VEHICLES_FOR_SALE) {
      expect(previewSrc(kind.id)).toBe(`/vehicles/${kind.id}.png`);
      /* A row draws these about 64 px wide. Anything heavier than this is a
         full-screen render that slipped in. */
      expect(statSync(`${DIR}${kind.id}.png`).size).toBeLessThan(80_000);
    }
  });

});
