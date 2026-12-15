/**
 * The winter look (`docs/research/2026-12-15-city-quality.md` §2): snow
 * falling, snow lying on everything that faces up, and a road of slush and
 * wet. The client draws it (`apps/client/src/world/winter/`); these are the
 * dials.
 */

export const WINTER = {
  /** Flakes in the box that travels with the camera. One draw call. */
  flakes: 9000,
  /** The box round the camera the flakes wrap in, metres: across and up. */
  boxM: 36,
  boxHighM: 18,
  /** Metres a second down, for the slowest and the fastest flake. */
  fallMin: 0.55,
  fallMax: 1.25,
  /** Sideways sway, metres, and how often a flake swings, per second. */
  swayM: 0.35,
  swayHz: 0.4,
  /** The drift the wind gives the whole fall, metres a second (x, z). */
  drift: [0.35, 0.12] as const,
  /** Flake size on screen at one metre, pixels, before the pixel ratio. */
  flakePx: 38,
  /** The largest a flake may draw, pixels before the pixel ratio, so none reads as a blob. */
  flakeMaxPx: 7,
  /** How white a flake is against the light, 0 to 1. */
  flakeOpacity: 0.85,

  /** How much lying snow there is, 0 to 1. */
  cover: 0.9,
  /** A surface tipped further than this from up gets none (cosine). */
  coverFacing: 0.55,
  /** Noise scale on lying snow, per metre: drifts, not a sheet. */
  coverNoise: 0.9,
  /** The lying snow's colour: blue-white, never paper white. */
  coverColour: '#e9eef6',
  /** What lifts a heap of snow out of the dusk: snow throws light back even in shade. */
  pileGlow: '#3b3d42',
  /** Below this height (metres) the ground is the street's, and gets slush instead. */
  groundBelowM: 0.04,

  /** The road: grey-white slush in patches, wet between them. */
  slush: 0.55,
  slushColour: '#b9bec4',
  /** The wet the street takes in winter (`STREET_WET`), 0 to 1. */
  wet: 0.85,
  /** The pavement's trodden snow, 0 to 1. */
  pavement: 0.7,

  /**
   * The cold over the hour's own look (`HOUR_LOOKS`): a cooler, slightly
   * quieter grade with blue in the shadows, and a thicker blue air. The
   * warm lights (windows, lamps, car lamps) are left as they are, so they
   * are the warm against the cold (research rule 1).
   */
  grade: {
    temperature: -0.42,
    saturation: -0.05,
    lift: [0, 0.004, 0.016] as const,
    gamma: 1.03,
  },
  fog: '#8ea0bd',
  /** How far the fog's own colour moves to the cold one, 0 to 1. */
  fogMix: 0.75,
  fogDensityScale: 2.2,
  /**
   * The winter sky, a gradient from the fog's own colour at the horizon up
   * through `mid` to `zenith`, so the far city melts into it and the
   * cold grade has nothing bright blue to fight. Three keys by the hour;
   * at dusk a low warm glow sits on one side, where the sun went down.
   */
  sky: {
    day: { zenith: '#8a9db6', mid: '#b4c0cf', glow: '#d9d6d2' },
    dusk: { zenith: '#16223f', mid: '#3a4b78', glow: '#c39a93' },
    night: { zenith: '#060a17', mid: '#141c35', glow: '#2a2c3a' },
    /** Hours: day holds until `duskFrom`, dusk is deepest at `duskAt`, night from `nightFrom`. */
    duskFrom: 16,
    duskAt: 19.3,
    nightFrom: 21.5,
    /** The morning, mirrored: night until `dawnFrom`, day from `dayFrom`. */
    dawnFrom: 5.5,
    dayFrom: 8.5,
    /** Where the glow sits, degrees round from north, and how wide, degrees. */
    glowAzimuthDeg: 250,
    glowWidthDeg: 70,
  },
} as const;
