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

/** One stop of the coastal sky, at one hour. Colours are sRGB hex. */
export interface SeaSkyKey {
  readonly hour: number;
  /** Straight up. */
  readonly zenith: string;
  /** At the horizon, looking away from the sun. */
  readonly horizon: string;
  /** The halo round the sun and the warm band on the horizon beneath it. */
  readonly glow: string;
  /** The sun's light, and the colour of its disc. */
  readonly sunColour: string;
  /** The sun's light at this hour, before the elevation fade at the horizon. */
  readonly sunIntensity: number;
  /** Hemisphere fill strength. */
  readonly fill: number;
  readonly fillSky: string;
  readonly fillGround: string;
  /** Open water far out, and over the shallows near the beach. */
  readonly waterDeep: string;
  readonly waterShallow: string;
  /** The sunlit and the shaded side of a cloud. */
  readonly cloudLit: string;
  readonly cloudShade: string;
  /** How much of the sky the cirrus covers, 0 to 1. */
  readonly cloudCover: number;
  /** How thick the air is: 1 is the reference golden hour. */
  readonly haze: number;
  /** 0 by day, 1 at full night: stars, the moon, lamp reflections. */
  readonly night: number;
}

export const SEA_SKY_KEYS: readonly SeaSkyKey[] = [
  {
    hour: 0,
    zenith: '#070d24',
    horizon: '#1f2a48',
    glow: '#2d3b63',
    sunColour: '#ff9a5a',
    sunIntensity: 0,
    fill: 0.32,
    fillSky: '#4a5a86',
    fillGround: '#1c2030',
    waterDeep: '#040b1e',
    waterShallow: '#0d2a3a',
    cloudLit: '#3a4466',
    cloudShade: '#141a30',
    cloudCover: 0.42,
    haze: 0.8,
    night: 1,
  },
  {
    hour: 5.3,
    zenith: '#1a2650',
    horizon: '#6a6480',
    glow: '#c98a78',
    sunColour: '#ff8a5a',
    sunIntensity: 0,
    fill: 0.42,
    fillSky: '#6e7aa2',
    fillGround: '#2c2c36',
    waterDeep: '#0b1a38',
    waterShallow: '#1e4652',
    cloudLit: '#c98f8a',
    cloudShade: '#3b3f5c',
    cloudCover: 0.45,
    haze: 1,
    night: 0.7,
  },
  {
    hour: 6.4,
    zenith: '#5a76a8',
    horizon: '#f0b48a',
    glow: '#ffb070',
    sunColour: '#ffa868',
    sunIntensity: 1.4,
    fill: 0.6,
    fillSky: '#b4bed8',
    fillGround: '#5a5048',
    waterDeep: '#183a6c',
    waterShallow: '#2f7d8c',
    cloudLit: '#ffc8a0',
    cloudShade: '#7a7a98',
    cloudCover: 0.45,
    haze: 1.1,
    night: 0.1,
  },
  {
    hour: 8.5,
    zenith: '#4f86c6',
    horizon: '#cfe0ea',
    glow: '#fff0d4',
    sunColour: '#ffe7c4',
    sunIntensity: 2.4,
    fill: 0.85,
    fillSky: '#cfe0f0',
    fillGround: '#8a7f6a',
    waterDeep: '#134a86',
    waterShallow: '#2fa6b0',
    cloudLit: '#ffffff',
    cloudShade: '#b8c4d6',
    cloudCover: 0.4,
    haze: 0.7,
    night: 0,
  },
  {
    hour: 12.5,
    zenith: '#3f7cc4',
    horizon: '#c6dcea',
    glow: '#fff8ea',
    sunColour: '#fff6e6',
    sunIntensity: 2.8,
    fill: 0.95,
    fillSky: '#d6e6f4',
    fillGround: '#94886e',
    waterDeep: '#0f4a8c',
    waterShallow: '#33b4b8',
    cloudLit: '#ffffff',
    cloudShade: '#c2ccda',
    cloudCover: 0.38,
    haze: 0.6,
    night: 0,
  },
  {
    hour: 16.8,
    zenith: '#4a7cb8',
    horizon: '#e2dccc',
    glow: '#ffe6b8',
    sunColour: '#ffe2b0',
    sunIntensity: 2.5,
    fill: 0.82,
    fillSky: '#d8dcde',
    fillGround: '#8c7e66',
    waterDeep: '#134682',
    waterShallow: '#2c9aa6',
    cloudLit: '#fff4e0',
    cloudShade: '#aab4c8',
    cloudCover: 0.42,
    haze: 0.85,
    night: 0,
  },
  {
    // The founder's frame: video1-07 and the level crossing.
    hour: 18.9,
    zenith: '#6d8cba',
    horizon: '#f3c98a',
    glow: '#ffd88a',
    sunColour: '#ffc27a',
    sunIntensity: 2.6,
    fill: 0.62,
    fillSky: '#c9c6cc',
    fillGround: '#7a6448',
    waterDeep: '#163f78',
    waterShallow: '#2a7f9a',
    cloudLit: '#ffe2b2',
    cloudShade: '#a59aaa',
    cloudCover: 0.5,
    haze: 1,
    night: 0,
  },
  {
    hour: 19.7,
    zenith: '#4a5c8e',
    horizon: '#f0956a',
    glow: '#ff9a58',
    sunColour: '#ff8a4c',
    sunIntensity: 1.2,
    fill: 0.46,
    fillSky: '#9a8eaa',
    fillGround: '#4c3e3c',
    waterDeep: '#132e5c',
    waterShallow: '#2a5c78',
    cloudLit: '#ff9c78',
    cloudShade: '#5e5878',
    cloudCover: 0.5,
    haze: 1.1,
    night: 0.15,
  },
  {
    // Blue hour: the sky's last light, lamps on.
    hour: 20.5,
    zenith: '#1e2a5a',
    horizon: '#6c6a92',
    glow: '#b0728a',
    sunColour: '#ff7a4a',
    sunIntensity: 0,
    fill: 0.36,
    fillSky: '#5e6894',
    fillGround: '#26242e',
    waterDeep: '#0a1a3c',
    waterShallow: '#1a3c52',
    cloudLit: '#8e6a86',
    cloudShade: '#2a2c48',
    cloudCover: 0.46,
    haze: 0.95,
    night: 0.65,
  },
  {
    hour: 21.8,
    zenith: '#081028',
    horizon: '#222c4a',
    glow: '#303e66',
    sunColour: '#ff9a5a',
    sunIntensity: 0,
    fill: 0.32,
    fillSky: '#4a5a86',
    fillGround: '#1c2030',
    waterDeep: '#040b1e',
    waterShallow: '#0d2a3a',
    cloudLit: '#3a4466',
    cloudShade: '#141a30',
    cloudCover: 0.42,
    haze: 0.8,
    night: 1,
  },
];

/**
 * The sun's path. Unlike `TIME_OF_DAY`, which is a lighting design for rooms
 * and never lets the sun below 18 degrees, this is an arc that rises out of
 * the land behind a seafront and sets into the sea, so the disc touches the
 * horizon at dusk. `bearing` follows `TIME_OF_DAY`'s convention: degrees,
 * 0 towards +Z, 90 towards +X.
 */
export const SEA_SOLAR_ARC = {
  rise: 6.2,
  set: 19.75,
  riseBearing: 20,
  setBearing: 196,
  /** At the top of the arc. */
  peakElevation: 64,
  /** Degrees of elevation over which the sun's light fades out at the horizon. */
  horizonFade: 3.5,
} as const;

/** The moon: up while the sun is down, crossing the sea's side of the sky. */
export const SEA_MOON_ARC = {
  rise: 19.2,
  /** Hours after midnight. */
  set: 6.6,
  riseBearing: 128,
  setBearing: 250,
  peakElevation: 38,
  colour: '#a9bce8',
  intensity: 0.55,
  /** Angular radius of the disc, in degrees (enlarged, as games do). */
  discDegrees: 1.6,
} as const;

/** The sky dome and its sun. */
export const SEA_SKY_DOME = {
  /** Radius of the dome around the camera, metres; inside every camera's far plane. */
  radius: 1800,
  /** Angular radius of the sun disc, degrees (enlarged from the real 0.27). */
  sunDiscDegrees: 1.25,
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
  /** World metres one tile of the detail normal texture covers, near and far layers. */
  detailTiles: [9, 31] as const,
  /** Scroll of each detail layer, metres a second. */
  detailSpeeds: [0.45, 0.22] as const,
  detailStrength: 0.55,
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
