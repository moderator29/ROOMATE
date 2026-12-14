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
  /** Vertical field of view, degrees. The aerial is a long lens, so it frames the block and not the county. */
  readonly fov: number;
}

/** The five distances the directive's §12 asks for, nearest last. */
export const REVIEW_SHOTS: readonly ReviewShot[] = [
  { id: 'aerial', label: 'Aerial, 300 m', distance: 300, height: 190, aimHeight: 0, fov: 15 },
  { id: 'street', label: 'Street, 60 m', distance: 60, height: 2.4, aimHeight: 4, fov: 42 },
  { id: 'follow', label: 'Low follow, 10 m', distance: 10, height: 1.9, aimHeight: 2.2, fov: 42 },
  { id: 'entrance', label: 'Entrance, 2 m', distance: 2, height: 1.5, aimHeight: 1.5, fov: 42 },
  { id: 'interior', label: 'Interior', distance: 0, height: 0, aimHeight: 0, fov: 42 },
];

export interface ReviewLight {
  readonly id: 'day' | 'dusk' | 'night';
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

/** Full night, for the night pass: the low follow, the interior and the close crops are shot again at this hour. */
export const REVIEW_NIGHT: ReviewLight = { id: 'night', label: 'Night', hours: 22 };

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

const NEXT = `${BENCH}/2026-12-14-next-gen`;
const LIFE = `${BENCH}/2026-12-14`;

/** The board frame for each kind of shot, by day and at dusk. */
export interface ReviewBoardFrames {
  readonly name: string;
  readonly frames: Readonly<Record<ReviewShotId, { readonly day: string; readonly dusk: string }>>;
}

const pair = (day: string, dusk: string): { readonly day: string; readonly dusk: string } => ({
  day,
  dusk,
});

/**
 * Repository paths of the board frames, by category and by shot: an aerial
 * beside an aerial, a street beside a street, a door beside a door, a day
 * frame beside a day reference and a dusk frame beside a dusk one. Each is
 * a frame `docs/research/QUALITY-BOARD.md` names for that category.
 */
export const REVIEW_BOARD: Readonly<Record<ReviewCategory, ReviewBoardFrames>> = {
  residential: {
    name: 'Residential',
    frames: {
      aerial: pair(
        `${ARCH}/ref-luxury-estate-courtyard-pools.jpg`,
        `${NEXT}/ref-gated-villa-estate-aerial.jpg`,
      ),
      street: pair(
        `${VIDEO}/ref-residential-street.jpg`,
        `${VEH}/ref-curved-villas-street-dusk.jpg`,
      ),
      follow: pair(`${HIGH}/ref-modern-duplex-street.jpg`, `${HIGH}/ref-neighbourhood-evening.jpg`),
      entrance: pair(
        `${ARCH}/ref-twin-villa-louvres-pool.jpg`,
        `${ARCH}/ref-modern-villa-evening.jpg`,
      ),
      interior: pair(
        `${ARCH}/ref-interior-living-garden-windows.jpg`,
        `${ARCH}/ref-interior-studio-balcony.jpg`,
      ),
    },
  },
  interiors: {
    name: 'Interiors',
    frames: {
      aerial: pair(
        `${LIFE}/03-estate-cutaway-overhead.png`,
        `${ARCH}/ref-penthouse-cutaway-pool.jpg`,
      ),
      street: pair(
        `${HIGH}/ref-modern-duplex-street.jpg`,
        `${VEH}/ref-curved-villas-street-dusk.jpg`,
      ),
      follow: pair(
        `${VEH}/ref-villa-pergola-terrace-pool.jpg`,
        `${ARCH}/ref-modern-villa-evening.jpg`,
      ),
      entrance: pair(
        `${ARCH}/ref-interior-studio-balcony.jpg`,
        `${ARCH}/ref-modern-villa-evening.jpg`,
      ),
      interior: pair(
        `${ARCH}/ref-interior-living-garden-windows.jpg`,
        `${VEH}/ref-interior-apartment-four-rooms.jpg`,
      ),
    },
  },
  city: {
    name: 'City',
    frames: {
      aerial: pair(
        `${HIGH}/ref-board-city-scale.jpg`,
        `${NEXT}/ref-nightlife-boulevard-neon-facades.jpg`,
      ),
      street: pair(`${VIDEO}/f5bed3e1-06.jpg`, `${ARCH}/ref-retail-street-towers-dusk.jpg`),
      follow: pair(`${VIDEO}/1ce1749c-08.jpg`, `${VIDEO}/ref-night-corner-cafe.jpg`),
      entrance: pair(`${VIDEO}/f5bed3e1-02.jpg`, `${NEXT}/ref-pedestrian-retail-street-dusk.jpg`),
      interior: pair(
        `${ARCH}/ref-mall-atrium-skylight.jpg`,
        `${VEH}/ref-mall-gallery-boutiques.jpg`,
      ),
    },
  },
  roads: {
    name: 'Roads and streets',
    frames: {
      aerial: pair(
        `${ARCH}/ref-community-clubhouse-pool-park.jpg`,
        `${NEXT}/ref-gated-villa-estate-aerial.jpg`,
      ),
      street: pair(`${VIDEO}/f5bed3e1-06.jpg`, `${NEXT}/ref-rainy-downtown-taxi-sportscar.jpg`),
      follow: pair(`${VIDEO}/5c27d63f-03.jpg`, `${VEH}/ref-curved-villas-street-dusk.jpg`),
      entrance: pair(`${VIDEO}/ref-downtown-crossing.jpg`, `${VIDEO}/ref-night-corner-cafe.jpg`),
      interior: pair(
        `${ARCH}/ref-mall-atrium-skylight.jpg`,
        `${VEH}/ref-mall-gallery-boutiques.jpg`,
      ),
    },
  },
  vehicles: {
    name: 'Vehicles',
    frames: {
      aerial: pair(`${LIFE}/04-estate-parking-cars.png`, `${VIDEO}/1ce1749c-13.jpg`),
      street: pair(`${VIDEO}/5c27d63f-03.jpg`, `${NEXT}/ref-rainy-downtown-taxi-sportscar.jpg`),
      follow: pair(`${VIDEO}/ref-plaza-car.jpg`, `${VIDEO}/1ce1749c-13.jpg`),
      entrance: pair(
        `${VEH}/ref-concept-hatch-ebike.jpg`,
        `${VEH}/ref-cruiser-bike-grand-tourer.jpg`,
      ),
      interior: pair(
        `${VEH}/ref-cruiser-bike-grand-tourer.jpg`,
        `${VEH}/ref-cruiser-bike-grand-tourer.jpg`,
      ),
    },
  },
  landscape: {
    name: 'Landscape and planting',
    frames: {
      aerial: pair(
        `${ARCH}/ref-rooftop-pool-amphitheatre.jpg`,
        `${ARCH}/ref-luxury-estate-courtyard-pools.jpg`,
      ),
      street: pair(`${ARCH}/ref-lake-resort-pool.jpg`, `${VEH}/ref-tower-lobby-rooftop-pool.jpg`),
      follow: pair(
        `${VEH}/ref-villa-pergola-terrace-pool.jpg`,
        `${ARCH}/ref-modern-villa-evening.jpg`,
      ),
      entrance: pair(
        `${ARCH}/ref-luxury-estate-courtyard-pools.jpg`,
        `${ARCH}/ref-twin-villa-louvres-pool.jpg`,
      ),
      interior: pair(
        `${ARCH}/ref-rooftop-pool-amphitheatre.jpg`,
        `${VEH}/ref-tower-lobby-rooftop-pool.jpg`,
      ),
    },
  },
  interface: {
    name: 'Interface and presentation',
    frames: {
      aerial: pair(`${LIFE}/01-overhead-neighbourhood.png`, `${VIDEO}/1ce1749c-13.jpg`),
      street: pair(`${VIDEO}/5c27d63f-03.jpg`, `${VIDEO}/1ce1749c-13.jpg`),
      follow: pair(`${LIFE}/02-pool-garden-landscape.png`, `${VIDEO}/1ce1749c-13.jpg`),
      entrance: pair(`${LIFE}/05-interior-ringlight.png`, `${VIDEO}/1ce1749c-13.jpg`),
      interior: pair(
        `${LIFE}/05-interior-ringlight.png`,
        `${VEH}/ref-cruiser-bike-grand-tourer.jpg`,
      ),
    },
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
  /** Close crops of the details a wide frame hides: a free camera each, in the scene's own metres. */
  readonly closeUps?: readonly ReviewCloseUp[];
}

export interface ReviewCloseUp {
  readonly tag: string;
  readonly label: string;
  readonly cam: readonly [number, number, number];
  readonly aim: readonly [number, number, number];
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
  {
    id: 'lab/home',
    tag: 'threshold-home',
    kind: 'lab',
    category: 'interiors',
    closeUps: [
      {
        tag: 'track',
        label: 'Glass, frame and track',
        cam: [45.4, 4.35, -13.1],
        aim: [47.6, 3.5, -11.2],
      },
      {
        tag: 'rail',
        label: 'Rail fixings and trough',
        cam: [49.6, 4.5, -10.2],
        aim: [47.6, 3.9, -8.6],
      },
      { tag: 'table', label: 'Set dressing', cam: [46.6, 4.5, -14.2], aim: [47.5, 3.75, -13.6] },
    ],
  },
  {
    id: 'lab/pool',
    tag: 'pool-kit',
    kind: 'lab',
    category: 'landscape',
    closeUps: [
      { tag: 'edge', label: 'Water edge and coping', cam: [8.4, 0.95, 3.9], aim: [6, 0.05, 2.3] },
      { tag: 'steps', label: 'Steps and handrail', cam: [-3.2, 1.5, 2.6], aim: [-5, 0, 0] },
      { tag: 'lounger', label: 'Lounger and towel', cam: [3.6, 1.2, 6.9], aim: [1.6, 0.4, 4.6] },
    ],
  },
  {
    id: 'lab/roof',
    tag: 'roof-park',
    kind: 'lab',
    category: 'landscape',
    closeUps: [
      {
        tag: 'edge',
        label: 'Infinity edge and rail',
        cam: [70.5, 14.7, -22.6],
        aim: [66, 13.4, -19.4],
      },
      { tag: 'steps', label: 'Seat-steps', cam: [72.4, 15, -26.5], aim: [77, 14.3, -30] },
      { tag: 'bar', label: 'Bar and stools', cam: [72.6, 15, -35.4], aim: [69.8, 14.4, -39.6] },
    ],
  },
  {
    id: 'lab/estate',
    tag: 'estate-gate',
    kind: 'lab',
    category: 'residential',
    closeUps: [
      { tag: 'barrier', label: 'Barrier and post', cam: [-65.4, 1.5, 4.4], aim: [-60.8, 1.1, 2.2] },
      { tag: 'window', label: 'Gatehouse window', cam: [-65.5, 1.7, 1.2], aim: [-62.6, 1.5, 5.6] },
      { tag: 'board', label: 'Events board', cam: [119.6, 1.8, 6.4], aim: [123.2, 1.6, 6.4] },
    ],
  },
];

/**
 * A frame is called blocked when one flat colour fills more than this share
 * of it: the camera is inside something, or against a wall.
 */
export const REVIEW_BLOCKED_SHARE = 0.55;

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
