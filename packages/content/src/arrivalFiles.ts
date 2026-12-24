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

import { CROWD_MODEL_DIR, CROWD_MODEL_IDS } from './city/crowd.js';
import {
  AIRPORT,
  FORKYARD_PLACE,
  GLASSWHARF,
  HOSPITAL,
  SEED_DISTRICT,
  SOCIAL_VENUE,
  THE_GREEN,
} from './city/places.js';

const laid = (folder: string, maps: readonly string[], type: string): string[] =>
  maps.map((map) => `/assets/${folder}/${map}.${type}`);

/** The small copy of a picture a place opens on, and how it turns into the whole one. */
export const FIRST_PICTURE = {
  pixels: 128,
  quality: 70,
  /** Seconds over which the whole picture sharpens out of the small one, once somebody is looking. */
  sharpenSeconds: 0.5,
} as const;

const FIRST = '.first.webp';

/** The small copy of a picture. One packed for the graphics card keeps its own name in it. */
export const firstCopyOf = (url: string): string => url.replace(/\.webp$/, '') + FIRST;

/** The whole picture a small copy stands for, or null where the file is itself. */
export const sharpOf = (url: string): string | null => {
  if (!url.endsWith(FIRST)) return null;
  const whole = url.slice(0, -FIRST.length);
  return whole.endsWith('.ktx2') ? whole : `${whole}.webp`;
};

/** The Green's own surfaces, the ground under his feet first. */
const GREEN_PICTURES: readonly string[] = ['gravel', 'stone', 'planks', 'boards', 'tiles'].flatMap(
  (set) => laid(`districts/textures/green/${set}`, ['color', 'normal'], 'webp'),
);

/** What the Row's ground and walls wear, the road under his feet first. */
const ROW_PICTURES: readonly string[] = [
  ...laid('road', ['asphalt_color', 'asphalt_normal', 'asphalt_rough'], 'ktx2'),
  ...laid('road', ['paving_color', 'paving_normal', 'paving_rough'], 'ktx2'),
  ...laid('textures/pbr/paving-slabs/1k', ['color', 'normal', 'orm'], 'webp'),
  ...laid('textures/surfaces/asphalt', ['normal', 'grain', 'rough'], 'ktx2'),
  ...laid('textures/surfaces/plaster', ['normal', 'grain', 'rough'], 'ktx2'),
  ...laid('districts/textures/plaster', ['color', 'normal', 'orm'], 'webp'),
  ...laid('districts/textures/tiles', ['color', 'normal', 'orm'], 'webp'),
];

/** The far copy of everybody in a crowd, which comes once the door is open. */
const CROWD_FILES = CROWD_MODEL_IDS.map((id) => `${CROWD_MODEL_DIR}/crowd/${id}.glb`);

/**
 * The FIRST SET of a place: the few files without which it is not itself.
 * They are asked for first and alone, and the door opens when they are in.
 * People, props and pictures at their full sharpness follow, the nearest
 * first, and fade in. Ground, paths, trees and buildings made in code need no
 * line here: they come with the place's code, which the door waits for anyway.
 *
 * A place without one opens by the older rule: when everything it asked for
 * is here, or nothing has arrived for a while (`perf/WorldWarmUp.tsx`).
 */
const FIRST_SET: Readonly<Record<string, readonly string[]>> = {
  [THE_GREEN]: ['/assets/sky/city-day-1k.webp', ...GREEN_PICTURES.map(firstCopyOf)],
  [SEED_DISTRICT]: [
    /* The light everything stands in: without it the whole street changes colour when it comes. */
    '/assets/sky/hdri/wide_street_01_256.hdr',
    '/assets/sky/city-day-1k.webp',
    ...ROW_PICTURES.map(firstCopyOf),
  ],
};

/** What the door of this place waits for, or nothing where it has no first set. */
export function firstSetOf(place: string): readonly string[] {
  return FIRST_SET[place] ?? [];
}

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
  [SEED_DISTRICT]: [...ROW_PICTURES, ...CROWD_FILES],
  [HOSPITAL]: ['/assets/raccoon/nurse.glb', '/assets/backdrops/view-city-low-day.webp'],
  [SOCIAL_VENUE]: ['/assets/gallery/rm-pendant-ring/rm-pendant-ring.glb'],
  [GLASSWHARF]: ['/assets/gallery/ph-street-lamp-01/ph-street-lamp-01.glb'],
  [THE_GREEN]: [...GREEN_PICTURES, ...CROWD_FILES],
  [FORKYARD_PLACE]: ['/assets/gallery/ph-street-lamp-01/ph-street-lamp-01.glb'],
};

/** What to fetch ahead for this place once its first set is in, or nothing where nobody has measured it. */
export function filesOnArrival(place: string): readonly string[] {
  return NEAR_THE_DOOR[place] ?? [];
}

/** The places measured, for the test that every file is really there. */
export const PLACES_MEASURED: readonly string[] = Object.keys({
  ...FIRST_SET,
  ...NEAR_THE_DOOR,
});
