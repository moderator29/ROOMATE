/**
 * The graphics pipeline, by device tier.
 *
 * `docs/QUALITY-BAR.md` (14 December): a sun with soft shadows, image-based
 * light from a sky, tone mapping and height fog for depth, then ambient
 * occlusion, bloom, a grade and anti-aliasing on top — scaled by what the
 * device can carry. Every number the renderer works to is here, so a tier
 * is tuned in one place and the client only reads it.
 *
 * Three tiers. `low` is the phone that is already struggling: no shadow map,
 * no post pass, the sky's light only. `mid` is the ordinary phone held
 * sideways: a fitted shadow map, the cheap half of the post stack. `high`
 * is a recent phone, a tablet or a desktop: everything.
 */

export type GraphicsTier = 'low' | 'mid' | 'high';

export interface TierSettings {
  /** Whether the sun casts a shadow map at all. */
  readonly shadows: boolean;
  /** Shadow map edge, in texels. */
  readonly shadowMapSize: number;
  /**
   * Half the side of the square the sun's shadow camera covers, in metres,
   * centred on the player. Fitted rather than district-wide: a phone cannot
   * afford a 236-metre shadow map at a resolution that reads.
   */
  readonly shadowReach: number;
  /**
   * The flat's own shadow map edge, in texels. It covers the whole home from
   * one fixed sun, so it is sized apart from the street's.
   */
  readonly homeShadowMapSize: number;
  /** The post-processing stack. Off on `low`. */
  readonly post: boolean;
  /** Screen-space ambient occlusion in corners and under things. */
  readonly ambientOcclusion: boolean;
  /** Glow on lamps, lit signs and tail lights. */
  readonly bloom: boolean;
  /**
   * Steps the glow is halved and grown back in, two full-screen passes each
   * less one. A phone's screen is small enough that the last steps, a few
   * pixels across, only lift the whole picture a hair.
   */
  readonly bloomSteps: number;
  /** Surface maps (normal, roughness, grain) streamed after first load. */
  readonly surfaceMaps: boolean;
  /**
   * Samples in the post stack's scene buffer. The canvas's own antialiasing
   * does nothing once the scene is drawn into the stack, and alpha to
   * coverage on leaves needs samples to feather into: with none, each leaf
   * edge is dithered into specks. Phone GPUs resolve samples on the tile,
   * so 4 costs them little.
   */
  readonly postSamples: number;
  /** Edge smoothing as a filter over the picture: three more full-screen passes. */
  readonly edgeFilter: boolean;
  /**
   * How many of the street's people nearest the camera are the full skinned
   * model; the rest are the far copy, all in one draw. Each is up to 12,000
   * triangles with a mixer and a face of its own. A phone held upright sees
   * a narrow slice of the street, so it needs fewer to fill the frame.
   */
  readonly crowdNear: number;
  /**
   * The share of the full detail distance (`VEHICLE_LOOK.detailM`,
   * `VEHICLE_FINISH.detailM`) at which this tier swaps a vehicle for its far
   * shell. A near car is up to 23,000 triangles and its shell under 4,600,
   * and a street in view holds dozens.
   */
  readonly vehicleDetail: number;
  /**
   * Towers further than this from the nearest building a player can walk to,
   * in metres, are drawn with painted walls only: no piers, ledges, mullions
   * or roof shrubs. Those are 14 to 30 cm wide, a pixel or less from there on
   * a phone, and were two thirds of the skyline's triangles. Measured from
   * the district, not the camera, so nothing changes as he walks.
   */
  readonly towerReliefM: number;
  /**
   * How far off, in metres, a passer-by is drawn as the lightest figure
   * (`CITY_CROWD_LITE`): a few hundred triangles instead of eleven hundred.
   * Never under 20: nobody close to the player gives anything up.
   */
  readonly crowdLiteM: number;
}

export const GRAPHICS_TIERS: Readonly<Record<GraphicsTier, TierSettings>> = {
  low: {
    shadows: false,
    shadowMapSize: 512,
    shadowReach: 18,
    homeShadowMapSize: 1024,
    post: false,
    ambientOcclusion: false,
    bloom: false,
    bloomSteps: 5,
    surfaceMaps: false,
    postSamples: 0,
    edgeFilter: false,
    crowdNear: 4,
    vehicleDetail: 0.35,
    towerReliefM: 120,
    crowdLiteM: 20,
  },
  mid: {
    shadows: true,
    shadowMapSize: 1024,
    shadowReach: 24,
    homeShadowMapSize: 1024,
    post: true,
    ambientOcclusion: false,
    bloom: true,
    bloomSteps: 5,
    surfaceMaps: true,
    postSamples: 4,
    /* Four samples a pixel already smooth the edges. */
    edgeFilter: false,
    crowdNear: 8,
    vehicleDetail: 0.55,
    towerReliefM: 200,
    crowdLiteM: 20,
  },
  high: {
    shadows: true,
    shadowMapSize: 2048,
    shadowReach: 34,
    homeShadowMapSize: 2048,
    post: true,
    ambientOcclusion: true,
    bloom: true,
    bloomSteps: 8,
    surfaceMaps: true,
    postSamples: 4,
    edgeFilter: true,
    /* The most there can be: `CROWD_LOD` says why sixteen. */
    crowdNear: 16,
    vehicleDetail: 1,
    towerReliefM: Infinity,
    crowdLiteM: 30,
  },
};

/**
 * How near the camera, in metres, a passer-by keeps the full model on a
 * device that has been slow for a while, and how far off it is let go. Fewer
 * people, but never the ones beside the player: halving the count instead put
 * the far copy, all facets, six metres from the lens.
 */
export const STRAINED_CROWD_NEAR = { radius: 11, release: 14 } as const;

/**
 * How far the player walks before the street's shadow map moves with them,
 * in metres. Between moves what stands still keeps its shadow without being
 * drawn again (`render/StillShadows.ts` in the client). The map reaches half
 * this further, so the edge never shows.
 */
export const SHADOW_STEP_M = 3;

/** The light out of doors: how hard the sky's image lights the street. */
export const CITY_LIGHT = {
  /** Tone mapping exposure under AgX. Measured by eye against the flat's. */
  exposure: 1.05,
  /**
   * How much the sky image lights and reflects in the street, by day.
   * Low on purpose: the sky image carries its own sun, and at half strength
   * it lit every face of every box evenly and washed the real sun's shadows
   * out of the frame (measured at 844x390, 14 December).
   */
  environmentByDay: 0.12,
  /** And at night, when the lamps and windows are doing the work. */
  environmentByNight: 0.03,
  /**
   * The balance between the sun and the fills, once the sky's image lights
   * the street. The flat's key is soft and even; a street in the reference
   * has a hard sun and shade that is a cooler, darker place.
   */
  sunScale: 2.1,
  hemisphereScale: 0.4,
  ambientScale: 0.5,
  /**
   * The share of the hemisphere and ambient fill kept at full night. At full
   * strength lawns glowed under a dark sky; much lower and building fronts
   * went black (Lane 9's road critique). The lamps light the street.
   */
  fillKeptAtNight: 0.7,
  /**
   * Real lamp light at night: this many point lights ride to the lamps and
   * lit shopfronts nearest the player, so the pavement under a lamp is lit
   * and a wet road shows the lamp in it. A fixed number, so nothing
   * recompiles as he walks. Never more than four in a street view: forward
   * lighting pays per light per pixel (`docs/research/street-level.md`).
   */
  nightLightsByTier: { low: 0, mid: 2, high: 4 },
  nightLightReach: 14,
  /* 4 until 16 December: the pools under the lamps barely read at dusk. */
  nightLightIntensity: 6,
  /** How wet the street is: always a little, more at night, soaked in rain. */
  wetByDay: 0.12,
  wetByNight: 0.75,
  wetInRain: 1,
  /** The sun's soft-shadow blur radius (PCF soft). */
  shadowRadius: 4,
  /** Shadow bias, against acne on the big flat road planes. */
  shadowBias: -0.0004,
  shadowNormalBias: 0.04,
} as const;

/**
 * Height fog: thick near the ground and thinning with height, so the far
 * end of a street goes into haze while the tower tops stay clear of it.
 */
export const HEIGHT_FOG = {
  /**
   * Fog density at street level, per metre. Halved on 15 December (CITY):
   * at 0.0035 a tower two blocks away was a grey ghost, and the founder's
   * frames have clear air with haze only on the far skyline.
   */
  density: 0.0017,
  /** How quickly the fog thins going up, per metre. */
  falloff: 0.045,
  /** The most fog a pixel may carry, so the far skyline is haze, not a wall. */
  maxAmount: 0.82,
} as const;

/** The post stack's numbers, for the tiers that draw it. */
export const POST_FX = {
  /**
   * Edges won back where the picture has fewer points than the screen
   * (`crispEffect.ts`): how strongly, the pixel ratio that needs none, and how
   * far under it the full strength is reached.
   */
  crispness: 0.6,
  crispFullRatio: 2,
  crispOver: 0.5,
  /** N8AO: radius in metres, intensity, and how far it fades. */
  aoRadius: 1.4,
  aoIntensity: 2.2,
  aoDistanceFalloff: 1,
  /** Occlusion is a cool deep shade, never black. */
  aoColour: '#1a1a2a',
  /** Bloom only on what is really bright: lamps, lit signs, tail lights. */
  bloomThreshold: 0.92,
  /**
   * Out of doors by day it starts higher: this many times the light a white
   * thing gives back in full sun. At 0.92 all the snow in the picture was a
   * lamp, and its glow lay over the street like a veil (the square, 23
   * December: snow measured 1.6, its brightest pixel 2.09).
   */
  bloomOverSunlitWhite: 1.45,
  bloomIntensity: 0.55,
  bloomSmoothing: 0.3,
  /** The grade: a touch of contrast and warmth, never a filter. */
  contrast: 0.08,
  saturation: 0.06,
  /** Vignette at the edges, so the eye goes to the middle of the street. */
  vignetteDarkness: 0.32,
  vignetteOffset: 0.35,
} as const;

/**
 * The surfaces the street is made of, as CC0 PBR sets baked to KTX2 by
 * `tools/textures/bake-surfaces.ts`. Each is a greyscale grain multiplied
 * into the instance's own colour (so the palette is kept), a normal map and
 * a roughness map. `metresPerTile` is how much ground one repeat covers.
 */
export const SURFACES = {
  asphalt: { metresPerTile: 4, roughness: 0.92, normalScale: 0.9 },
  paving: { metresPerTile: 2.4, roughness: 0.85, normalScale: 1 },
  plaster: { metresPerTile: 3, roughness: 0.9, normalScale: 0.6 },
} as const;

export type SurfaceId = keyof typeof SURFACES;

/**
 * The skyline beyond the district: low towers in haze on every side, so no
 * view ends in the clear colour. Seeded, so every device sees the same city.
 */
export const CITY_SKYLINE = {
  /** How far past the district's edge the ring starts and ends, metres. */
  inner: 60,
  outer: 230,
  /** Towers in the ring. One instanced mesh, so this is matrices, not calls. */
  count: 220,
  minHeight: 18,
  maxHeight: 95,
  minWidth: 14,
  maxWidth: 34,
  /** The towers are tinted towards the haze by this much. */
  haze: 0.45,
  /** Stone, steel, sand and slate: the far city's four facade tones. */
  tints: ['#b9b2a6', '#9aa3ab', '#c7b9a2', '#8f96a0'],
  /** How bright the lit panes burn at full night. */
  nightGlow: 1.6,
  seed: 0x5ca1e,
} as const;
