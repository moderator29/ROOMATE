import { existsSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { PLACES_MEASURED, filesOnArrival, firstSetOf, interiorAt, sharpOf } from '@roomate/content';
import { sceneFor } from './sceneFor.ts';

const onDisk = (url: string): string =>
  fileURLToPath(new URL(`../../public${url}`, import.meta.url));

it.each(PLACES_MEASURED)('%s is a place, and every file fetched ahead for it exists', (place) => {
  expect(sceneFor(place) ?? interiorAt(place)).not.toBeNull();
  const files = [...firstSetOf(place), ...filesOnArrival(place)];
  expect(files.length).toBeGreaterThan(0);
  expect(files.filter((url) => !existsSync(onDisk(url)))).toEqual([]);
  expect(new Set(files).size).toBe(files.length);
});

/* At 1.6 Mbit this much is six tenths of a second, most of it the light a street stands in. */
const FIRST_SET_MOST = 120_000;

it.each(PLACES_MEASURED)(
  '%s opens on little, and every small picture has its whole one',
  (place) => {
    const first = firstSetOf(place);
    const weight = first.reduce((sum, url) => sum + statSync(onDisk(url)).size, 0);
    expect(weight).toBeLessThan(FIRST_SET_MOST);
    const whole = first.map(sharpOf).filter((url) => url !== null);
    expect(whole.filter((url) => !existsSync(onDisk(url)))).toEqual([]);
  },
);

it('asks for nothing ahead where nothing was measured', () => {
  expect(filesOnArrival('nowhere')).toEqual([]);
});
