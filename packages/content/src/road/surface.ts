/**
 * What the road's surfaces are made of, and how they answer the rain.
 *
 * These are the numbers behind the road kit's default material set. The
 * textures themselves are generated at load from these numbers (no bytes on
 * the first load); Lane 2's CC0 material sets replace them through one hook
 * (`setRoadMaterialSet` in the client) without anything here changing.
 *
 * Colours are sRGB hexes of the surface's *dry* albedo. Real asphalt is
 * darker than people paint it (an aged surface reflects about 10 to 15% of
 * the light, fresh about 5%), and the references read as a mid grey only
 * because of the sky in them: the material is dark, the light makes it grey.
 */

export const ASPHALT = {
  /** Albedo of the binder between the stones, aged. */
  base: '#4a4a4b',
  /** The stones: lighter, some warm, some cool. */
  aggregateLight: '#8b8986',
  aggregateDark: '#2d2d2f',
  /** Metres one texture tile covers. */
  tile: 3.2,
  /** Large, slow variation in tone, so no two lanes of road match. */
  macroScale: 23,
  macroStrength: 0.26,
  /** Dry roughness, and how far wheel tracks polish it. */
  roughness: 0.9,
  trackPolish: 0.06,
  /** Oil and tyre darkening down the middle of a lane. */
  laneStain: 0.08,
  /** Patches per 100 square metres at full wear. */
  patchDensity: 0.9,
  /**
   * A patch: at most one in each square of `cellM`, its sides between `minM`
   * and `maxM`, its edge wandering `raggedM` either way under a seal that
   * darkens it by `seal` and is worn through in places. Metres. Never as wide
   * as a lane or a parking bay: 2.7 m square with a ruled edge, one ended
   * across the whole of the bay at Number 14 as a black line.
   */
  patch: { cellM: 4.5, minM: 0.7, maxM: 1.6, raggedM: 0.09, sealM: 0.05, seal: 0.26 },
  normalStrength: 0.9,
  /**
   * The photographed set is a fresh, coarse, near-black mix. Lifted to the
   * grey of a road with years of tyres on it, its stones pressed flat.
   */
  photo: { lift: 1.5, normal: 0.42 },
} as const;

/** Concrete footway slabs. */
export const PAVING = {
  base: '#a7a39b',
  /** Per-slab tint spread, as a fraction of the base. */
  slabSpread: 0.07,
  joint: '#5e5b55',
  tile: 2.4,
  roughness: 0.82,
  normalStrength: 0.7,
  /** Dark stains (gum, drips, tree drop) per square metre. */
  stains: 0.25,
} as const;

/** Granite kerb stone, the reference duplex street's. */
export const KERB_STONE = {
  base: '#9c9a96',
  speckleLight: '#d2d0cb',
  speckleDark: '#4b4a49',
  tile: 1.0,
  roughness: 0.7,
} as const;

/** Tactile paving: buff concrete with raised blisters. */
export const TACTILE = {
  base: '#b9a27a',
  roughness: 0.78,
} as const;

/** The gutter channel in front of the kerb: smooth concrete, often damp. */
export const GUTTER = {
  base: '#7c7a75',
  roughness: 0.75,
} as const;

/** A grass verge. Lane 2 owns landscaping; this is the kit's own strip. */
export const VERGE = {
  base: '#5d7440',
  tip: '#86995a',
  roughness: 0.95,
} as const;

/**
 * Wet response. `wetness` is `docs/design/WEATHER.md` §6's one shared value,
 * 0 dry to 1 soaked.
 */
export const WET = {
  /** Albedo multiplier when fully wet. Water darkens porous stone by 30 to 50%. */
  darken: 0.55,
  /** Roughness when wet, and in a puddle. */
  roughness: 0.32,
  puddleRoughness: 0.04,
  /** Puddles start forming above this wetness. */
  puddleFrom: 0.35,
  /** Fraction of an open road surface that can hold water when soaked. */
  puddleCover: 0.16,
  /** How much of the sky a dry, rough surface shows at a grazing angle. */
  dryReflection: 0.35,
  /** How strongly the sky shows in the wet surface, and more in a puddle. */
  envBoost: 2.6,
  puddleSky: 2.5,
  /** A lamp's reflection in the wet reaches this many times its pool's range. */
  reflectionReach: 4,
} as const;

/** Lights on the ground: streetlamp pools and their wet reflections. */
export const ROAD_LIGHTS = {
  /** The most lamps one material lights at once; the nearest win. */
  maxLights: 24,
  /** And on the low device tier. */
  maxLightsLow: 8,
} as const;

/**
 * The approved CC0 texture sets, KTX2, streamed after first load
 * (`apps/client/src/world/road/roadAssets.ts`). `metres` is the real-world
 * size of one tile, from the source's own dimensions.
 */
export const ROAD_ASSETS = {
  path: '/assets/road/',
  sets: {
    asphalt: {
      color: 'asphalt_color.ktx2',
      rough: 'asphalt_rough.ktx2',
      normal: 'asphalt_normal.ktx2',
      metres: 2.1,
    },
    paving: {
      color: 'paving_color.ktx2',
      rough: 'paving_rough.ktx2',
      normal: 'paving_normal.ktx2',
      metres: 1.8,
    },
  },
} as const;
