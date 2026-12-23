import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { PLACES_MEASURED, filesOnArrival, interiorAt } from '@roomate/content';
import { sceneFor } from './sceneFor.ts';

const onDisk = (url: string): string =>
  fileURLToPath(new URL(`../../public${url}`, import.meta.url));

it.each(PLACES_MEASURED)('%s is a place, and every file fetched ahead for it exists', (place) => {
  expect(sceneFor(place) ?? interiorAt(place)).not.toBeNull();
  const files = filesOnArrival(place);
  expect(files.length).toBeGreaterThan(0);
  expect(files.filter((url) => !existsSync(onDisk(url)))).toEqual([]);
  expect(new Set(files).size).toBe(files.length);
});

it('asks for nothing ahead where nothing was measured', () => {
  expect(filesOnArrival('nowhere')).toEqual([]);
});
