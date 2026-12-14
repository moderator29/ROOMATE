/**
 * The review harness's shot list (W-01 in `docs/IDEAS.md`).
 *
 * One fixed set of frames for any place, so every lane's work is judged the
 * same way: from the air, down the street, from the low follow camera, at the
 * door and inside, by day and at dusk. The board frame each one is put beside
 * comes from `docs/research/QUALITY-BOARD.md`; the paths below are that
 * board's own first frames, category by category, and nothing else.
 */

import { CORNER_SHOP, HOSPITAL } from '../city/places.js';

/** The board's seven categories. */
export type ReviewCategory =
  'residential' | 'interiors' | 'city' | 'roads' | 'vehicles' | 'landscape' | 'interface';

export type ReviewShotId = 'aerial' | 'street' | 'follow' | 'entrance' | 'interior';

export interface ReviewShot {
  readonly id: ReviewShotId;
  readonly label: string;
  /** Metres from the door to the camera. Zero for the interior frame. */
  readonly distance: number;
  /** Camera height above the ground, metres. */
  readonly height: number;
  /** How high up the front the camera aims, metres. */
  readonly aimHeight: number;
}

/** The five distances the directive's §12 asks for, nearest last. */
export const REVIEW_SHOTS: readonly ReviewShot[] = [
  { id: 'aerial', label: 'Aerial, 300 m', distance: 300, height: 190, aimHeight: 0 },
  { id: 'street', label: 'Street, 60 m', distance: 60, height: 2.4, aimHeight: 4 },
  { id: 'follow', label: 'Low follow, 10 m', distance: 10, height: 1.9, aimHeight: 2.2 },
  { id: 'entrance', label: 'Entrance, 2 m', distance: 2, height: 1.5, aimHeight: 1.5 },
  { id: 'interior', label: 'Interior', distance: 0, height: 0, aimHeight: 0 },
];

export interface ReviewLight {
  readonly id: 'day' | 'dusk';
  readonly label: string;
  /** Hour on the sim clock. */
  readonly hours: number;
}

/**
 * Late morning, and the middle of the blue hour: `BLUE_HOUR` in `slots.ts`
 * runs twenty sim minutes from 19:00, and its middle is when warm windows
 * read against a sky that still has colour.
 */
export const REVIEW_LIGHTS: readonly ReviewLight[] = [
  { id: 'day', label: 'Day', hours: 11 },
  { id: 'dusk', label: 'Dusk', hours: 19 + 9 / 60 },
];

/** Every frame is shot at the main playing size. */
export const REVIEW_MAIN_SIZE = { name: 'phone', width: 844, height: 390 } as const;

/** The street frame is shot at these two as well. */
export const REVIEW_EXTRA_SIZES = [
  { name: 'phone-small', width: 780, height: 360 },
  { name: 'desktop', width: 1440, height: 900 },
] as const;

const BENCH = 'docs/refs/benchmark';
const VIDEO = `${BENCH}/2026-12-14-quality-bar`;
const ARCH = `${BENCH}/2026-12-14-architecture-interiors`;
const HIGH = `${BENCH}/2026-12-14-high-gen`;
const VEH = `${BENCH}/2026-12-14-vehicles-residential`;

export interface ReviewBoardFrames {
  readonly name: string;
  /** The board frame a day shot is put beside. */
  readonly day: string;
  /** The board frame a dusk shot is put beside. */
  readonly dusk: string;
  /** The board frame the interior shot is put beside. */
  readonly interior: string;
}

/** Repository paths of the board frames, by category. */
export const REVIEW_BOARD: Readonly<Record<ReviewCategory, ReviewBoardFrames>> = {
  residential: {
    name: 'Residential',
    day: `${HIGH}/ref-modern-duplex-street.jpg`,
    dusk: `${ARCH}/ref-modern-villa-evening.jpg`,
    interior: `${ARCH}/ref-interior-living-garden-windows.jpg`,
  },
  interiors: {
    name: 'Interiors',
    day: `${ARCH}/ref-interior-living-garden-windows.jpg`,
    dusk: `${ARCH}/ref-interior-studio-balcony.jpg`,
    interior: `${ARCH}/ref-interior-living-garden-windows.jpg`,
  },
  city: {
    name: 'City',
    day: `${VIDEO}/f5bed3e1-06.jpg`,
    dusk: `${ARCH}/ref-retail-street-towers-dusk.jpg`,
    interior: `${ARCH}/ref-mall-atrium-skylight.jpg`,
  },
  roads: {
    name: 'Roads and streets',
    day: `${VIDEO}/f5bed3e1-06.jpg`,
    dusk: `${VEH}/ref-curved-villas-street-dusk.jpg`,
    interior: `${ARCH}/ref-interior-living-garden-windows.jpg`,
  },
  vehicles: {
    name: 'Vehicles',
    day: `${VIDEO}/5c27d63f-03.jpg`,
    dusk: `${VIDEO}/1ce1749c-13.jpg`,
    interior: `${VEH}/ref-cruiser-bike-grand-tourer.jpg`,
  },
  landscape: {
    name: 'Landscape and planting',
    day: `${ARCH}/ref-rooftop-pool-amphitheatre.jpg`,
    dusk: `${ARCH}/ref-lake-resort-pool.jpg`,
    interior: `${ARCH}/ref-interior-living-garden-windows.jpg`,
  },
  interface: {
    name: 'Interface and presentation',
    day: `${VIDEO}/1ce1749c-13.jpg`,
    dusk: `${VIDEO}/5c27d63f-03.jpg`,
    interior: `${VIDEO}/1ce1749c-13.jpg`,
  },
};

/**
 * What the harness needs to know about a place beyond the registry.
 *
 * `district`: a place in the destination registry, shot standing in the
 * generated district. `lab`: a module that is not placed in the city yet
 * (a recommendation built as a new module), shot in the recommendations yard.
 */
export interface ReviewTarget {
  /** A registry place id, or a lab scene id. */
  readonly id: string;
  /** A short file-safe tag for the output folder. */
  readonly tag: string;
  readonly kind: 'district' | 'lab';
  readonly category: ReviewCategory;
}

/**
 * Places with a say in how they are judged. A registry place that is not
 * listed is still shot: `reviewTargetFor` gives it the city board.
 */
export const REVIEW_TARGETS: readonly ReviewTarget[] = [
  { id: CORNER_SHOP, tag: 'corner-shop-street', kind: 'district', category: 'roads' },
  { id: HOSPITAL, tag: 'the-mend', kind: 'district', category: 'city' },
  { id: 'lab/street/larkhill', tag: 'larkhill-street', kind: 'lab', category: 'residential' },
  { id: 'lab/street/hillcrest', tag: 'hillcrest-street', kind: 'lab', category: 'residential' },
  { id: 'lab/street/tower-quay', tag: 'tower-quay-street', kind: 'lab', category: 'roads' },
  { id: 'lab/street/old-lanes', tag: 'old-lanes-street', kind: 'lab', category: 'roads' },
  { id: 'lab/street/the-green', tag: 'the-green-street', kind: 'lab', category: 'roads' },
  { id: 'lab/home', tag: 'threshold-home', kind: 'lab', category: 'interiors' },
  { id: 'lab/pool', tag: 'pool-kit', kind: 'lab', category: 'landscape' },
  { id: 'lab/roof', tag: 'roof-park', kind: 'lab', category: 'landscape' },
  { id: 'lab/estate', tag: 'estate-gate', kind: 'lab', category: 'residential' },
];

/** The frame budget below the horizon that may be the clear colour: none. */
export const REVIEW_VOID_LIMIT = 0;

/** The clear colour the void probe paints, so an undrawn pixel is unmistakable. */
export const REVIEW_VOID_COLOUR = '#ff00ff';

/** The target for an id: a listed one, or a registry place on the city board. */
export function reviewTargetFor(id: string): ReviewTarget {
  const listed = REVIEW_TARGETS.find((target) => target.id === id || target.tag === id);
  if (listed !== undefined) return listed;
  const tag = id.split('/').slice(-1)[0] ?? id;
  return { id, tag, kind: id.startsWith('lab/') ? 'lab' : 'district', category: 'city' };
}
