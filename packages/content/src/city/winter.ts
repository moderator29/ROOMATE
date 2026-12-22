/**
 * The winter look (`docs/research/2026-12-15-city-quality.md` §2): snow
 * falling, snow lying on everything that faces up, and a road of slush and
 * wet. The client draws it (`apps/client/src/world/winter/`); these are the
 * dials.
 */

export const WINTER = {
  /** The sky in a word on the HUD clock while snow is falling: never "Clear" in a snowfall. */
  skyName: 'Snow',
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
  flakePx: 30,
  /** The largest a flake may draw, pixels before the pixel ratio, so none reads as a blob. */
  flakeMaxPx: 4.5,
  /** Flakes fade in between these distances from the lens, metres, so none sits on a face. */
  flakeNearM: [2.5, 7],
  /** How white a flake is against the light, 0 to 1. */
  flakeOpacity: 0.85,

  /** The shade in a paw print trodden into it. */
  printColour: '#7f93ad',

  /** How much lying snow there is, 0 to 1. */
  cover: 0.9,
  /** A surface tipped further than this from up gets none (cosine). */
  /* Low enough that awnings, bonnets and sloped shelter roofs hold snow too (16 December). */
  coverFacing: 0.3,
  /** Noise scale on lying snow, per metre: drifts, not a sheet. */
  coverNoise: 0.9,
  /** The lying snow's colour: blue-white, never paper white. */
  coverColour: '#e9eef6',
  /**
   * The light lying snow gives back on its own (16 December, follow-up 3:
   * "snow settles visibly"): enough that a cap on a roof, a sill or a car
   * reads white at dusk, never so much that it glows at night.
   */
  capGlow: '#20242c',
  /** What lifts a heap of snow out of the dusk: snow throws light back even in shade. */
  pileGlow: '#3b3d42',
  /** Below this height (metres) the ground is the street's, and gets slush instead. */
  groundBelowM: 0.04,

  /** The road: grey-white slush down the crowns and lane edges, wet in the tracks. */
  slush: 0.6,
  /** Markings keep this share of the road's slush, so the paint reads crisp. */
  paintSlush: 0.35,
  slushColour: '#b9bec4',
  /** The wet the street takes in winter (`STREET_WET`), 0 to 1. */
  wet: 0.85,
  /** And on a bright day: melt in the tracks, the rest dry and crisp. */
  wetClear: 0.35,
  /** The pavement's trodden snow, 0 to 1. */
  pavement: 0.85,

  /**
   * The cold over the hour's own look (`HOUR_LOOKS`): a cooler, slightly
   * quieter grade with blue in the shadows, and a thicker blue air. The
   * warm lights (windows, lamps, car lamps) are left as they are, so they
   * are the warm against the cold (research rule 1).
   */
  grade: {
    /* -0.42 until 16 December: it turned the lit windows blue-white; warm against cold needs the warm kept. */
    temperature: -0.3,
    saturation: -0.05,
    lift: [0, 0.004, 0.016] as const,
    gamma: 1.03,
  },
  fog: '#8ea0bd',
  /** How far the fog's own colour moves to the cold one, 0 to 1. */
  fogMix: 0.75,
  /* 2.2 until 16 December: the skyline went to milk behind the first block ("looks dry"). */
  fogDensityScale: 1.6,
  /**
   * The winter sky, a gradient from the fog's own colour at the horizon up
   * through `mid` to `zenith`, so the far city melts into it and the
   * cold grade has nothing bright blue to fight. Three keys by the hour;
   * at dusk a low warm glow sits on one side, where the sun went down.
   */
  /**
   * Breath in the cold (Lane F, CH-25): every raccoon near the lens breathes
   * out a small cloud now and then. Seconds between breaths (each raccoon
   * keeps its own beat), how long a cloud lives, how far it drifts forward
   * and up, metres, how big it grows, and how many can hang at once.
   */
  breath: {
    everyS: 3.2,
    lifeS: 1.5,
    driftM: 0.32,
    riseM: 0.18,
    startM: 0.05,
    endM: 0.34,
    opacity: 0.28,
    /** The mouth's height on an adult raccoon (1.31 m tall, the head is half of it), and its reach ahead of the face. */
    mouthM: 0.86,
    aheadM: 0.16,
    /** Only raccoons this near the lens breathe where it shows. */
    nearM: 22,
    pool: 160,
  },

  /**
   * Cold idles (Lane F, CH-26): a raccoon stood still in the snow this long,
   * seconds, starts to shiver and rub its paws, for `shiverS` in every
   * `everyS`.
   */
  coldIdle: { afterS: 3.5, everyS: 7, shiverS: 2.4 },

  /**
   * A winter afternoon is short: the street's light runs ahead of the clock
   * from midday, by `shiftH` hours from `fullFrom` to `holdTo`, and falls
   * back to the clock by `endAt`, so half past five is blue dusk with the
   * windows and lamps lit, not grey daylight (15 December, the founder's
   * note on the 17.6 still). Hours.
   */
  /* shiftH was 2.6 until 16 December: at 16:30 the street was still grey day; now it glows. */
  light: { shiftH: 3.4, rampFrom: 12, fullFrom: 16.5, holdTo: 18.8, endAt: 24 },

  sky: {
    day: { zenith: '#8a9db6', mid: '#b4c0cf', glow: '#d9d6d2' },
    dusk: { zenith: '#1a2448', mid: '#4a4c86', glow: '#e3a08e' },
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
    glowWidthDeg: 120,
    /** How strongly the warm band all round the horizon shows at deepest dusk, 0 to 1. */
    bandShare: 0.45,
  },
} as const;

/**
 * Snow lying on a car (`snowOnCar`): how long it takes to settle on one left
 * standing and to blow off one that is driven, seconds. The bonnet is warm,
 * so it is the last to whiten and the first to clear.
 */
export const CAR_SNOW = {
  settle: { roof: 240, bonnet: 420 },
  clear: { roof: 60, bonnet: 20 },
  /** Where the roof and the bonnet begin, as shares of the car's height: below is bumpers and sills. */
  roofAbove: 0.82,
  bonnetAbove: 0.52,
} as const;
