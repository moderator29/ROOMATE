/**
 * The look of a frame: which sky lights it, how the air hangs in it and how
 * it is graded, by district and by hour (`docs/HIGH-GEN-UPGRADE.md` items 2,
 * 5 and 9; the client module is `apps/client/src/render/foundation/`).
 *
 * One table for every scene, so a street, a lobby and a living room at the
 * same hour agree about the light. An hour key sets the base: the sky, the
 * fog and the grade at that hour. A district then leans on it: downtown is
 * crisper and cooler, the coast warmer and hazier, an interior has no fog
 * and a warmer grade. Hours between keys are blended; the sky's image is the
 * nearer key's, because two images cannot be blended cheaply.
 *
 * Every sky is an approved Poly Haven HDRI from the gallery register
 * (`assets/gallery/register.json`), CC0, logged in ASSETS.csv.
 */

/** The skies a frame can be lit from, each an approved gallery entry. */
export const HDRIS = {
  'wide-street': { slug: 'wide_street_01', gallery: 'ph-hdri-wide-street-01' },
  'sky-on-fire': { slug: 'the_sky_is_on_fire', gallery: 'ph-hdri-the-sky-is-on-fire' },
  'rooftop-night': { slug: 'rooftop_night', gallery: 'ph-hdri-rooftop-night' },
  'suburban-garden': { slug: 'suburban_garden', gallery: 'ph-hdri-suburban-garden' },
  'vignaioli-night': { slug: 'vignaioli_night', gallery: 'ph-hdri-vignaioli-night' },
  'urban-courtyard': { slug: 'urban_courtyard_02', gallery: 'ph-hdri-urban-courtyard-02' },
  /* A lamp-lit road at night, not a day sky. */
  'preller-drive': { slug: 'preller_drive', gallery: 'ph-hdri-preller-drive' },
} as const;

export type HdriId = keyof typeof HDRIS;

/**
 * The sizes a sky is served at. A sky that only lights a scene is blurred by
 * PMREM, so it loads the 256 file: the same light in the flat, at about a
 * quarter of the 512's bytes (`tools/render/downsize-hdri.py`,
 * `docs/screens/perf/hdri-256-before-after.jpg`). A sky shown as the
 * backdrop loads the 1k file. The 512 file is kept for anything that wants it.
 */
export type HdriSize = '256' | '512' | '1k';

/** Where a sky is served from, by its id and size. */
export function hdriUrl(id: HdriId, size: HdriSize = '1k'): string {
  return `/assets/sky/hdri/${HDRIS[id].slug}_${size}.hdr`;
}

type Light = readonly [number, number, number];

/**
 * Each sky's own light in three bands, linear, averaged from its 256 file:
 * above 40 degrees, within 20 of the horizon, and below 40 degrees down.
 * What a scene is lit by until the file lands, so the two agree.
 */
export const HDRI_BANDS: Readonly<
  Record<HdriId, { readonly top: Light; readonly horizon: Light; readonly bottom: Light }>
> = {
  'wide-street': {
    top: [4.664, 4.097, 3.599],
    horizon: [0.162, 0.179, 0.187],
    bottom: [0.164, 0.143, 0.125],
  },
  'sky-on-fire': {
    top: [0.776, 0.731, 1.134],
    horizon: [0.884, 0.492, 0.47],
    bottom: [0.068, 0.043, 0.043],
  },
  'rooftop-night': {
    top: [0.198, 0.155, 0.301],
    horizon: [1.712, 1.437, 1.269],
    bottom: [0.127, 0.109, 0.071],
  },
  'suburban-garden': {
    top: [2.195, 2.312, 2.572],
    horizon: [0.075, 0.114, 0.112],
    bottom: [0.089, 0.135, 0.036],
  },
  'vignaioli-night': {
    top: [0.007, 0.006, 0.007],
    horizon: [3.106, 2.887, 2.376],
    bottom: [0.028, 0.022, 0.01],
  },
  'urban-courtyard': {
    top: [1.478, 1.493, 1.556],
    horizon: [0.156, 0.137, 0.108],
    bottom: [0.127, 0.106, 0.09],
  },
  'preller-drive': {
    top: [0.02, 0.022, 0.051],
    horizon: [0.849, 0.708, 0.686],
    bottom: [0.008, 0.007, 0.003],
  },
};

/** The places a frame can be in, as far as the light is concerned. */
export const LOOK_DISTRICTS = [
  'downtown',
  'residential',
  'coastal',
  'park',
  'mall',
  'airport',
  'interior',
] as const;
export type LookDistrict = (typeof LOOK_DISTRICTS)[number];

/** The four sky bands a district picks an image for. */
export type SkyBand = 'day' | 'golden' | 'dusk' | 'night';

/**
 * A colour grade, applied as a 3D lookup table after tone mapping.
 * The neutral grade (all zero, gains and gamma of one) changes nothing.
 */
export interface Grade {
  /** Added to the shadows, as an RGB colour from 0 to about 0.06. */
  readonly lift: readonly [number, number, number];
  /** Multiplies the highlights, per channel, around 1. */
  readonly gain: readonly [number, number, number];
  /** Above 1 opens the mid-tones; below 1 deepens them. */
  readonly gamma: number;
  /** Around a mid-grey pivot: 0.1 is a touch more. */
  readonly contrast: number;
  /** 0.1 is a touch richer, -0.1 a touch flatter. */
  readonly saturation: number;
  /** Positive warms (red up, blue down), negative cools. About -1 to 1. */
  readonly temperature: number;
}

export interface HourLook {
  readonly hour: number;
  readonly band: SkyBand;
  /** How hard the sky's image lights and reflects. */
  readonly environment: number;
  /** Fog colour, tinted to the sky at that hour; never grey. */
  readonly fog: string;
  /** Fog density at street level, per metre. */
  readonly fogDensity: number;
  readonly grade: Grade;
}

/** The base look round the clock. Hours are blended between these keys. */
export const HOUR_LOOKS: readonly HourLook[] = [
  {
    hour: 0,
    band: 'night',
    environment: 0.05,
    fog: '#2a3550',
    fogDensity: 0.0024,
    grade: {
      lift: [0.0, 0.01, 0.035],
      gain: [0.94, 0.98, 1.06],
      gamma: 1.04,
      contrast: 0.12,
      saturation: 0.08,
      temperature: -0.35,
    },
  },
  {
    hour: 6.5,
    band: 'golden',
    /* The sky's picture has its own sun straight up: at 0.12 it lit the ground until no low sun showed on it. */
    environment: 0.08,
    fog: '#c9b3a6',
    fogDensity: 0.0026,
    grade: {
      lift: [0.02, 0.012, 0.02],
      gain: [1.04, 1.0, 0.96],
      gamma: 1.02,
      contrast: 0.06,
      saturation: 0.04,
      temperature: 0.3,
    },
  },
  {
    hour: 10,
    band: 'day',
    environment: 0.16,
    fog: '#b7cad8',
    fogDensity: 0.0016,
    grade: {
      lift: [0.004, 0.006, 0.012],
      gain: [1.0, 1.0, 1.0],
      gamma: 1.0,
      contrast: 0.08,
      saturation: 0.06,
      temperature: 0.05,
    },
  },
  {
    hour: 16,
    band: 'day',
    environment: 0.15,
    fog: '#c4cfd6',
    fogDensity: 0.0017,
    grade: {
      lift: [0.006, 0.006, 0.01],
      gain: [1.02, 1.0, 0.98],
      gamma: 1.0,
      contrast: 0.08,
      saturation: 0.06,
      temperature: 0.12,
    },
  },
  {
    hour: 18.5,
    band: 'golden',
    environment: 0.08,
    fog: '#d9a98a',
    fogDensity: 0.0022,
    grade: {
      lift: [0.02, 0.008, 0.024],
      gain: [1.07, 1.0, 0.92],
      gamma: 1.03,
      contrast: 0.1,
      saturation: 0.1,
      temperature: 0.5,
    },
  },
  {
    hour: 20,
    band: 'dusk',
    environment: 0.08,
    fog: '#5b5a7e',
    fogDensity: 0.0024,
    grade: {
      lift: [0.012, 0.006, 0.04],
      gain: [1.02, 0.97, 1.04],
      gamma: 1.04,
      contrast: 0.12,
      saturation: 0.1,
      temperature: -0.1,
    },
  },
  {
    hour: 22,
    band: 'night',
    environment: 0.05,
    fog: '#2a3550',
    fogDensity: 0.0024,
    grade: {
      lift: [0.0, 0.01, 0.035],
      gain: [0.94, 0.98, 1.06],
      gamma: 1.04,
      contrast: 0.12,
      saturation: 0.08,
      temperature: -0.35,
    },
  },
];

export interface DistrictLook {
  /** The sky's image in each band. */
  readonly skies: Readonly<Record<SkyBand, HdriId>>;
  /** Multiplies the hour's sky light. */
  readonly environmentScale: number;
  /** Multiplies the hour's fog; 0 is no fog at all. */
  readonly fogScale: number;
  /** Leans the hour's grade: added to its temperature, saturation and contrast. */
  readonly lean: {
    readonly temperature: number;
    readonly saturation: number;
    readonly contrast: number;
  };
}

export const DISTRICT_LOOKS: Readonly<Record<LookDistrict, DistrictLook>> = {
  /* Glass and stone: a crisp, slightly cool city with neon at night. */
  downtown: {
    skies: {
      day: 'wide-street',
      /* CITY, 15 December: at golden hour downtown's shade is lit by a blue
         sky, so the warmth comes from the sun alone (ref 12: warm sun on
         cool shade). The burning sky is the painted one (`citySky.ts`). */
      golden: 'wide-street',
      dusk: 'rooftop-night',
      night: 'rooftop-night',
    },
    environmentScale: 1.1,
    /* CITY, 15 December: the far towers keep their edges and golden hour
       stays warm sun on cool shade, not a brown wash (coordinator's note). */
    fogScale: 0.6,
    lean: { temperature: -0.16, saturation: 0.02, contrast: 0.05 },
  },
  /* Leafy modern homes: green, soft and a little warm. */
  residential: {
    skies: {
      /* Not the garden sky: its green bounce turned cream boards mint (HOMES, 15 Dec). */
      day: 'wide-street',
      golden: 'sky-on-fire',
      dusk: 'vignaioli-night',
      night: 'vignaioli-night',
    },
    environmentScale: 1,
    fogScale: 0.8,
    lean: { temperature: 0.06, saturation: 0.03, contrast: 0 },
  },
  /* Salt air: warmer, hazier, the far end of the front goes pale. */
  coastal: {
    skies: {
      day: 'wide-street',
      golden: 'sky-on-fire',
      dusk: 'preller-drive',
      night: 'preller-drive',
    },
    environmentScale: 1.1,
    fogScale: 1.35,
    lean: { temperature: 0.12, saturation: 0.02, contrast: -0.02 },
  },
  park: {
    skies: {
      day: 'suburban-garden',
      golden: 'sky-on-fire',
      dusk: 'vignaioli-night',
      night: 'vignaioli-night',
    },
    environmentScale: 1,
    fogScale: 1,
    lean: { temperature: 0.04, saturation: 0.05, contrast: 0 },
  },
  /* Bright retail: clean whites, reflections in polished floors. */
  mall: {
    skies: {
      day: 'urban-courtyard',
      golden: 'urban-courtyard',
      dusk: 'rooftop-night',
      night: 'rooftop-night',
    },
    /* The skylight's courtyard sky is dim against a mall's lit stone: lifted, measured by eye at 844x390 (MALL, 15 December). */
    environmentScale: 2.4,
    fogScale: 0.3,
    lean: { temperature: 0.02, saturation: 0.02, contrast: 0.02 },
  },
  airport: {
    skies: {
      day: 'wide-street',
      golden: 'sky-on-fire',
      dusk: 'rooftop-night',
      night: 'rooftop-night',
    },
    environmentScale: 1.2,
    fogScale: 1.2,
    lean: { temperature: 0.03, saturation: 0.02, contrast: 0.02 },
  },
  /* A room: lit by its window and its lamps, no haze, warmer than outside. */
  interior: {
    skies: {
      day: 'urban-courtyard',
      golden: 'urban-courtyard',
      dusk: 'rooftop-night',
      night: 'rooftop-night',
    },
    environmentScale: 1.6,
    fogScale: 0,
    lean: { temperature: 0.1, saturation: 0.02, contrast: 0.02 },
  },
};

/** The size of the grade's lookup table, per side. 32 is smooth and costs 128 KB. */
export const GRADE_LUT_SIZE = 32;

/**
 * The PBR texture ladder: which size of a material set each tier loads.
 * Quality is scaled down on phones, never switched off (`HIGH-GEN-UPGRADE`
 * item 9): the low tier still gets real materials, at 1k.
 */
export const TEXTURE_LADDER = { low: '1k', mid: '1k', high: '2k' } as const;
export type TextureSize = (typeof TEXTURE_LADDER)[keyof typeof TEXTURE_LADDER];

/**
 * The PBR material sets baked into the game (`tools/render/bake-pbr.ts`),
 * each from an approved gallery entry. Every set has `color`, `normal` and
 * `orm` (occlusion, roughness, metalness in R, G, B) at 1k and 2k, as WebP.
 */
export const PBR_SETS = {
  'terrazzo-white': {
    gallery: 'acg-terrazzo013',
    source: 'Terrazzo013',
    tileMetres: 2,
  },
  'terrazzo-speckled': {
    gallery: 'acg-terrazzo018',
    source: 'Terrazzo018',
    tileMetres: 2,
  },
  'paving-slabs': {
    gallery: 'acg-pavingstones150',
    source: 'PavingStones150',
    tileMetres: 2,
  },
  /** Light oak boards: living rooms, ref 16. */
  'oak-light': {
    gallery: 'acg-woodfloor051',
    source: 'WoodFloor051',
    tileMetres: 2,
  },
  /**
   * The one oak (`MATERIAL_LIBRARY.oak`): the prop kit's Poly Haven veneer
   * laid as 20 cm by 1 m boards, baked by `tools/textures/bake-oak-boards.ts`
   * rather than from an ambientCG set, so the flat's floor and the kit's
   * furniture are the same wood.
   */
  'oak-boards': {
    baker: 'tools/textures/bake-oak-boards.ts',
    source: 'oak_veneer_01',
    tileMetres: 2,
  },
  /** The same oak in wide, long boards with quiet joints: Loft 3B's floor, from the same baker. */
  'oak-wide': {
    baker: 'tools/textures/bake-oak-boards.ts',
    source: 'oak_veneer_01',
    tileMetres: 2,
  },
  /** Warm oak boards: bedrooms. */
  'oak-warm': {
    gallery: 'acg-woodfloor064',
    source: 'WoodFloor064',
    tileMetres: 2,
  },
  /** Smooth warm plaster walls. */
  'plaster-smooth': {
    gallery: 'acg-plaster001',
    source: 'Plaster001',
    tileMetres: 2,
  },
  /** Painted plaster walls. */
  'plaster-painted': {
    gallery: 'acg-paintedplaster017',
    source: 'PaintedPlaster017',
    tileMetres: 2,
  },
  /** Microcement floors and walls. */
  microcement: {
    gallery: 'acg-concrete034',
    source: 'Concrete034',
    tileMetres: 2,
  },
  /** Slatted timber feature walls. */
  'slat-wall': {
    gallery: 'acg-woodsiding008',
    source: 'WoodSiding008',
    tileMetres: 2,
  },
  /** Upholstery weave. The scan is pale grey: the material's colour tints it cream. */
  'cream-weave': {
    gallery: 'acg-fabric086',
    source: 'Fabric086',
    tileMetres: 0.6,
  },
  /** Pale veined marble; the scan is cool grey, so tint it warm white. */
  'marble-white': {
    gallery: 'acg-marble012',
    source: 'Marble012',
    tileMetres: 2,
  },
  /** Dark stone counters. */
  'marble-dark': {
    gallery: 'acg-marble016',
    source: 'Marble016',
    tileMetres: 2,
  },
  /** Travertine stone floors. */
  travertine: {
    gallery: 'acg-travertine009',
    source: 'Travertine009',
    tileMetres: 1.5,
  },
} as const;

export type PbrSetId = keyof typeof PBR_SETS;

/** Where a set's map is served from, at a size. */
export function pbrUrl(id: PbrSetId, size: TextureSize, map: 'color' | 'normal' | 'orm'): string {
  return `/assets/textures/pbr/${id}/${size}/${map}.webp`;
}

/**
 * The physical sky (`@takram/three-atmosphere`, `@takram/three-clouds`):
 * the sky drawn from the sun's height, the air between the camera and the
 * far buildings, and on tablets and desktops real clouds.
 *
 * The game's world is placed on a neutral mid latitude so the sky has an
 * honest horizon; no city, country or landmark is implied. The sun still
 * comes from the game's own clock (`skyAt`), not from a calendar.
 */
export const PHYSICAL_SKY = {
  /** Where on the globe the frame sits, in degrees. Mid latitude, no place named. */
  latitude: 35,
  longitude: 0,
  /**
   * The sky's radiance is physical and far brighter than the scene's
   * materials; this brings it to the scene's exposure. Measured by eye
   * against the HDRI sky at 844x390, 15 December.
   */
  skyExposure: 3,
  /** The far land below the horizon, past the end of the world's own ground: a dusty mid grey. */
  groundAlbedo: '#4a4640',
  /** The far ground disc (`FarGround.tsx`): how wide, and how far under the street. */
  farGroundRadius: 3000,
  farGroundDrop: 0.05,
  /** How much of the sky the clouds cover, 0 to 1, by day band. */
  cloudCoverage: { day: 0.34, golden: 0.42, dusk: 0.45, night: 0.3 },
  /** The clouds' quality preset on the devices that draw them. */
  cloudQuality: 'medium',
  /** The blue noise the clouds' ray marcher jitters with: edge and depth, in texels. */
  noiseSize: 64,
  noiseDepth: 16,
} as const;

/**
 * Wet ground after rain (`apps/client/src/render/foundation/wetSurface.ts`):
 * how dark and how glossy a soaked surface goes, and the size of the
 * puddles it gathers. Wetness itself, 0 to 1, comes from the weather.
 */
export const WET_SURFACE = {
  /** A soaked surface's colour as a share of its dry colour. */
  darken: 0.62,
  /** A puddle's roughness: near a mirror, so it holds the sky. */
  puddleRoughness: 0.06,
  /** How far damp (not puddled) ground goes toward the puddle's gloss. */
  dampGloss: 0.45,
  /** Puddles per metre: 0.3 gives puddles a couple of metres across. */
  puddleScale: 0.3,
  /** How soft a puddle's edge is, in noise units. */
  puddleEdge: 0.12,
} as const;
