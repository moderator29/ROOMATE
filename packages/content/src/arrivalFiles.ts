/**
 * The files the door of a place waits for, beyond its code: what stands
 * nearest to where he comes in. They are asked for as soon as he picks the
 * place or walks up to its door (`game/aheadOfHim.ts`), so most of them are
 * here before he sets off.
 *
 * Measured, not guessed: what the production build fetched before each door
 * opened (23 December), without what the flat had fetched already. A file
 * missing from here is only fetched later, when the place itself asks; one
 * that no longer exists fails `arrivalFiles.test.ts`.
 */

import {
  AIRPORT,
  FORKYARD_PLACE,
  GLASSWHARF,
  HOSPITAL,
  SEED_DISTRICT,
  SOCIAL_VENUE,
} from './city/places.js';

const laid = (folder: string, maps: readonly string[], type: string): string[] =>
  maps.map((map) => `/assets/${folder}/${map}.${type}`);

const NEAR_THE_DOOR: Readonly<Record<string, readonly string[]>> = {
  [AIRPORT]: [
    ...laid('textures/pbr/terrazzo-white/1k', ['color', 'normal', 'orm'], 'webp'),
    ...laid('textures/building/cladding', ['normal', 'grain', 'rough'], 'webp'),
    ...laid('textures/building/concrete', ['normal', 'grain', 'rough'], 'webp'),
    '/assets/sky/hdri/wide_street_01_256.hdr',
    '/assets/gallery/ph-steel-frame-shelves-01/ph-steel-frame-shelves-01.glb',
    '/assets/gallery/ph-calathea-orbifolia-01/ph-calathea-orbifolia-01.glb',
    '/assets/raccoon/caretaker.glb',
    '/assets/raccoon/banker.glb',
  ],
  [SEED_DISTRICT]: [
    ...laid('textures/surfaces/paving', ['normal', 'grain', 'rough'], 'ktx2'),
    ...laid('textures/surfaces/asphalt', ['normal', 'grain', 'rough'], 'ktx2'),
    ...laid('textures/surfaces/plaster', ['normal', 'grain', 'rough'], 'ktx2'),
    ...laid('road', ['paving_color', 'paving_normal', 'paving_rough'], 'ktx2'),
    ...laid('road', ['asphalt_color', 'asphalt_normal', 'asphalt_rough'], 'ktx2'),
    ...laid('textures/pbr/paving-slabs/1k', ['color', 'normal', 'orm'], 'webp'),
    ...laid('districts/textures/plaster', ['color', 'normal', 'orm'], 'webp'),
    ...laid('districts/textures/tiles', ['color', 'normal', 'orm'], 'webp'),
  ],
  [HOSPITAL]: ['/assets/raccoon/nurse.glb', '/assets/backdrops/view-city-low-day.webp'],
  [SOCIAL_VENUE]: ['/assets/gallery/rm-pendant-ring/rm-pendant-ring.glb'],
  [GLASSWHARF]: ['/assets/gallery/ph-street-lamp-01/ph-street-lamp-01.glb'],
  [FORKYARD_PLACE]: ['/assets/gallery/ph-street-lamp-01/ph-street-lamp-01.glb'],
};

/** What to fetch ahead for this place, or nothing where nobody has measured it. */
export function filesOnArrival(place: string): readonly string[] {
  return NEAR_THE_DOOR[place] ?? [];
}

/** The places measured, for the test that every file is really there. */
export const PLACES_MEASURED: readonly string[] = Object.keys(NEAR_THE_DOOR);
