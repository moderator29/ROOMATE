/**
 * The sea, the sky and the shore, as numbers (Lane 38, 14 December 2026).
 *
 * Matched to the founder's coastal references
 * (`docs/refs/benchmark/2026-12-14-coastal-rail/frames/video1-07.jpg` and
 * `ref-level-crossing-sea.png`): a low sun with a soft halo over pale
 * streaked cirrus, a narrow glitter column on deep-blue water, white foam
 * bands rolling up dark wet sand, and a warm haze on the horizon.
 *
 * The client modules in `apps/client/src/world/sea/` read every number here;
 * none of them carries a tuning value of its own (CLAUDE.md §8). See
 * `docs/design/coast/SEA-SKY.md` for how they fit the existing `TIME_OF_DAY`.
 */

import type { DeviceTier } from '../perf/budgets.js';

/** One stop of the water's own colour, at one hour. Colours are sRGB hex. */
export interface SeaWaterKey {
  readonly hour: number;
  /** Open water far out, and over the shallows near the beach. */
  readonly deep: string;
  readonly shallow: string;
}

/**
 * The sky, the sun and the moon over the sea are the city's (`OUTDOOR_SUN`,
 * `CITY_SKY_KEYS`), so the coast, the parks and the quay stand under the same
 * light as Market Row. Only the water's own colour is kept here.
 */
export const SEA_WATER_KEYS: readonly SeaWaterKey[] = [
  { hour: 0, deep: '#040b1e', shallow: '#0d2a3a' },
  { hour: 5.3, deep: '#0b1a38', shallow: '#1e4652' },
  { hour: 6.4, deep: '#123058', shallow: '#2f7d8c' },
  { hour: 8.5, deep: '#0d3565', shallow: '#2fa6b0' },
  { hour: 12.5, deep: '#0b3668', shallow: '#33b4b8' },
  { hour: 16.8, deep: '#0e3563', shallow: '#2c9aa6' },
  { hour: 18.9, deep: '#11305e', shallow: '#2a7f9a' },
  { hour: 19.7, deep: '#132e5c', shallow: '#2a5c78' },
  { hour: 20.5, deep: '#0a1a3c', shallow: '#1a3c52' },
  { hour: 21.8, deep: '#040b1e', shallow: '#0d2a3a' },
];

/**
 * Which way round the coast's places lie. Market Row's evening sun goes down
 * at the end of its street, on the -X side; the coast is laid out with its
 * sea at -Z, and there the sun goes down over the water. A bearing on
 * Market Row, taken from this, is the bearing at the coast (and in the parks
 * and quarters built on the coast's axes).
 */
export const COAST_BEARING = 112;

/** The sky dome and its sun. */
export const SEA_SKY_DOME = {
  /** Radius of the dome around the camera, metres; inside every camera's far plane. */
  radius: 1800,
  /** Angular radius of the sun disc and the moon's, degrees (enlarged from the real 0.27). */
  sunDiscDegrees: 1.25,
  moonDiscDegrees: 1.6,
  /** How bright the disc is drawn before tone mapping. */
  sunDiscBrightness: 9,
  /** The tight halo and the wide one round the sun, as cosine powers and strengths. */
  haloTight: { power: 180, strength: 1.4 },
  haloWide: { power: 9, strength: 0.55 },
  /** How far up the horizon band reaches, as a power on height (lower is taller). */
  gradientPower: 0.42,
  /** The cirrus: plane height factor, scale, stretch, drift in units a second. */
  cloudScale: 0.55,
  cloudStretch: 4.2,
  cloudDrift: 0.004,
  /** Stars: how many cells across the sky, and the share lit. */
  starDensity: 380,
  starShare: 0.012,
} as const;

/** One Gerstner wave band. Direction is degrees in the sea plane relative to straight onshore. */
export interface SeaWave {
  readonly direction: number;
  readonly wavelength: number;
  readonly steepness: number;
  readonly amplitude: number;
}

/** Longest first; the tiers use the first N. */
export const SEA_WAVES: readonly SeaWave[] = [
  { direction: 0, wavelength: 34, steepness: 0.32, amplitude: 0.38 },
  { direction: -22, wavelength: 19, steepness: 0.3, amplitude: 0.2 },
  { direction: 28, wavelength: 13, steepness: 0.28, amplitude: 0.12 },
  { direction: -48, wavelength: 7.5, steepness: 0.22, amplitude: 0.06 },
  { direction: 62, wavelength: 4.6, steepness: 0.2, amplitude: 0.035 },
];

/** The water's surface away from the waves. */
export const SEA_SURFACE = {
  /** How much of the sun that lights the land is in the water's glitter, which has a glare of its own. */
  sunShare: 0.7,
  /** World metres one tile of the detail normal texture covers, near and far layers. */
  detailTiles: [9, 31] as const,
  /** Scroll of each detail layer, metres a second. */
  detailSpeeds: [0.45, 0.22] as const,
  detailStrength: 0.46,
  /** Depth over which the shallows' colour turns to the deep colour, metres. */
  deepDepth: 6,
  /** The glitter: a very tight lobe, and the broad sheen under it. */
  glitterPower: 900,
  glitterStrength: 22,
  sheenPower: 60,
  sheenStrength: 0.9,
  /** Air thickness over the water, per metre, scaled by the key's haze. */
  hazeDensity: 0.00085,
  /** Below this depth, metres, the waves are damped towards the beach. */
  waveDampDepth: 2.4,
  /** Lamp reflection streaks: how tight and how bright. */
  lampPower: 220,
  lampStrength: 3.2,
} as const;

/** The surf zone and the swash. Distances are metres along the seaward direction. */
export const SEA_SHORE = {
  /** How far out the waves break. */
  breakDistance: 34,
  /** Spacing between foam bands in the surf zone. */
  bandSpacing: 11,
  /** Seconds between one band and the next reaching the beach. */
  period: 7.5,
  /** How far up the sand the swash runs, at most. */
  swashReach: 5.5,
  /** Share of the cycle spent running up; the rest is the backwash. */
  runUpShare: 0.32,
  /** How long a just-uncovered strip stays glossy, metres behind the edge. */
  filmLength: 1.6,
  /** Foam colour (lit by the hour's light). */
  foam: '#f4f6f2',
  /** Height of a rolling foam crest above the water, metres. */
  crestLift: 0.12,
  /** The waterline is not ruled straight: a gentle bay, metres deep, and its length along the shore. */
  curveAmplitude: 2.4,
  curveWavelength: 130,
} as const;

/** The beach: a gentle slope under the water and up to a berm. */
export const SEA_BEACH = {
  /** Drop per metre seaward. */
  slope: 0.045,
  /** Where the slope flattens out above the waterline, metres; a promenade starts here. */
  bermHeight: 1.1,
  /** Depth across the shore the sand mesh covers: landward, seaward. */
  landward: 34,
  seaward: 46,
  dry: '#d9c29a',
  wet: '#7d6a52',
  /** The glossy film the backwash leaves. */
  film: '#5e5444',
  rippleWavelength: 0.55,
  rippleStrength: 0.35,
  grainStrength: 0.25,
} as const;

/** The far side: our own island, and boats. Never the reference's landmark. */
export const SEA_HORIZON = {
  islandDistance: 1350,
  /** Bearing of the island from the shore origin, degrees off straight seaward. */
  islandBearing: 21,
  islandLength: 210,
  islandHeight: 34,
  islandRock: '#3a3a3c',
  /** How far the haze has eaten into the island's colour. */
  islandHaze: 0.48,
  boats: [
    { distance: 620, bearing: -18, sail: true },
    { distance: 980, bearing: 33, sail: true },
    { distance: 1500, bearing: -5, sail: false },
  ],
} as const;

/** What each device tier spends on the sea and the sky. */
export interface SeaTier {
  readonly waves: number;
  /** The near patch's side in metres and its grid. */
  readonly patchSize: number;
  readonly patchSegments: number;
  readonly cloudOctaves: number;
  readonly detailLayers: 1 | 2;
  readonly shadowMap: number;
}

export const SEA_TIERS: Readonly<Record<DeviceTier, SeaTier>> = {
  low: {
    waves: 3,
    patchSize: 140,
    patchSegments: 96,
    cloudOctaves: 3,
    detailLayers: 1,
    shadowMap: 1024,
  },
  mid: {
    waves: 4,
    patchSize: 170,
    patchSegments: 140,
    cloudOctaves: 4,
    detailLayers: 2,
    shadowMap: 2048,
  },
  high: {
    waves: 5,
    patchSize: 220,
    patchSegments: 200,
    cloudOctaves: 5,
    detailLayers: 2,
    shadowMap: 2048,
  },
};

/**
 * A seafront as a place mounts it (`SeaSky`): the land ends at a seawall,
 * the beach lies below it and the waterline is further out.
 */
export const SEA_SEAFRONT = {
  /** Sand between the foot of the seawall and the still waterline, metres. */
  beachWidth: 22,
  /** How far the still water sits below the land at the top of the wall, metres. */
  wallDrop: 2.1,
  /** The wall's thickness, seaward of the land's edge. */
  wallThickness: 0.7,
  /** The wall's concrete, and the darker band the spray keeps wet at its foot. */
  wallConcrete: '#b4ac9c',
  wallFoot: '#7c7466',
} as const;
