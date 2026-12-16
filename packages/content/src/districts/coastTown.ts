/**
 * The coastal tram town (DISTRICTS, atlas item 3; refs 02 and 16 in
 * `docs/refs/benchmark/2026-12-15-city-life-districts/`).
 *
 * The line, the halt and the crossing keep `COAST_LAYOUT` (`../coast/rail.ts`)
 * so the tram's timetable and the crossing's timing are unchanged. This is
 * everything around them: the land, the sea, the town and its streets.
 * Coordinates: x along the track, y up, z across it with the sea at -z.
 */

import type { LandformSpec } from './landforms.js';

/** The water and the land around the town. */
export const COAST_TOWN_LAND: readonly LandformSpec[] = [
  /* The wooded headland the seafront road runs out to, ahead along -x. */
  {
    id: 'headland',
    x: -560,
    z: -170,
    rx: 300,
    rz: 120,
    turn: 0.35,
    height: 78,
    level: -1.8,
    cliff: 0.8,
    forest: 0.85,
    crown: 5,
    conifer: false,
    beach: false,
    flatTop: false,
    granite: 34,
    seed: 1.7,
  },
  /* A table-topped island off the halt, where the sun sets. */
  {
    id: 'sunset-island',
    x: -140,
    z: -820,
    rx: 150,
    rz: 55,
    turn: 0.08,
    height: 34,
    level: -1.8,
    cliff: 0.9,
    forest: 0.55,
    crown: 6,
    conifer: false,
    beach: false,
    flatTop: true,
    granite: 17,
    seed: 4.2,
  },
  /* A far, hazy cape across the bay. */
  {
    id: 'far-cape',
    x: -1500,
    z: -1300,
    rx: 700,
    rz: 160,
    turn: 0.5,
    height: 150,
    level: -1.8,
    cliff: 0.5,
    forest: 0.4,
    crown: 12,
    conifer: false,
    beach: true,
    flatTop: false,
    granite: 48,
    seed: 8.9,
  },
  /* The green hills behind the town. */
  {
    id: 'back-hills',
    x: 40,
    z: 330,
    rx: 900,
    rz: 210,
    turn: 0,
    height: 95,
    level: -2,
    cliff: 0.1,
    forest: 0.9,
    crown: 6,
    conifer: false,
    beach: false,
    flatTop: false,
    seed: 2.6,
  },
];

/** The sea off the beach: low enough that the seawall stands a metre over the sand. */
export const COAST_TOWN_SEA = {
  level: -1.8,
  shallow: '#2e8c98',
  deep: '#174a70',
} as const;

/**
 * The apartment blocks on the land side, and the street behind them.
 * Storey heights and depths in metres; blocks are three or four storeys
 * with balconies facing the sea, as in the founder's coastal frames.
 */
export const COAST_TOWN_BLOCKS = {
  /** The first row's sea face, z. */
  frontZ: 15,
  depth: 11,
  storey: 3.0,
  ground: 0.5,
  storeys: [3, 4] as const,
  width: [16, 26] as const,
  gap: [5, 9] as const,
  balconyDepth: 1.3,
  /** The second row, behind a lane. */
  backRowZ: 42,
  /** Clear of the crossing road and its pavements either side. */
  roadClear: 10,
} as const;

/** The timber rail fence each side of the line, and the town's poles and wires. */
export const COAST_TOWN_STREET = {
  fence: { seaZ: -2.25, landZ: 2.35, postEvery: 2.1, height: 1.15, rails: 3 },
  poles: { z: -4.25, every: 34, height: 10.5 },
  landPoles: { z: 11.2, every: 30, height: 9.5 },
} as const;

/**
 * The tram's paint: a deep sea-green skirt and roof either side of a cream
 * window band, with a thin brass line between. A generic two-tone, our own:
 * no real operator's livery, crest or lettering.
 */
export const COAST_TRAM_LIVERY = {
  lower: '#2d6550',
  band: '#ece3c9',
  roof: '#2a5a48',
  line: '#c6a14a',
  /** Metres above the rail head where each colour starts. */
  bandFrom: 1.56,
  roofFrom: 3.0,
} as const;

/**
 * The outdoor chase camera the districts are judged from
 * (`docs/design/VISUAL-REBOOT.md` §2.1): behind and a little above the
 * raccoon, the horizon in frame. SYSTEMS owns the live camera; these are
 * the numbers the review page's `game` shot uses until it lands.
 */
export const DISTRICT_CHASE_CAMERA = {
  /** Metres above the raccoon's feet. */
  height: 2.0,
  /** Metres behind him. */
  back: 4.4,
  /** Vertical field of view, degrees. */
  fov: 55,
  /** Metres above his feet the camera aims at. */
  aim: 1.15,
} as const;

/**
 * How a district is lit against the coastal sky's own numbers
 * (`DistrictLight.tsx`): a harder sun, a lighter fill and lighter sky
 * reflections than the seafront's even light, for long shadows and cool
 * shade; and fog from far out, metres.
 */
export const DISTRICT_LIGHT = {
  sun: 1.45,
  fill: 0.42,
  environment: 0.62,
  fogNear: 320,
  fogFar: 4600,
} as const;
