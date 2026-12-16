/**
 * The shared material library: wood, fabric, metal, glass and stone, defined
 * once (recommendations wave 57, MAT-002 to MAT-010).
 *
 * Before this, every area built its own: the client had 18 material files and
 * glass was made three ways (Phong in the flat, Physical in the building kit,
 * Standard in the stations and coast). From now on the oak in a cupboard, a
 * mall bench and a station timber is one oak, and a lane that needs a finish
 * reads it from here. Every entry is a three.js Standard material, or a
 * Physical one where the finish needs it (fabric sheen, glass's index of
 * refraction). Nothing here uses transmission: it is too dear on a phone.
 *
 * The prop kit (`tools/props`) already reads its oak, walnut, fabrics,
 * metals, stone and glass from here. The game builds them with
 * `apps/client/src/scene/materials/sharedMaterial.ts`. The board of every
 * entry under noon and night light is `docs/screens/materials/`
 * (`pnpm props materials`).
 *
 * The numbers are measured, never guessed: a textured finish's colour and
 * roughness are the means of the kit surface the main coordinator approved
 * (the 512 px maps `tools/props/surfaces.ts` makes), and a plain finish's are
 * the kit palette's approved swatch. A fabric's colour is the tint the kit
 * wears it in most. Retune on the board, then here, never in a lane's file.
 *
 * The material files that still build their own, and the lane that owns each.
 * Each lane moves its own file onto the library as it next works in it:
 *
 * | File (under apps/client/src/)                    | Owner                       |
 * | ------------------------------------------------ | --------------------------- |
 * | scene/props/materials.ts                         | Lane B (apartment, MAT-001) |
 * | scene/wornMaterials.ts                           | Lane 22 (worn kit)          |
 * | scene/studio/characterMaterial.ts                | Lane C (characters)         |
 * | world/activity/materials.ts                      | Systems (sports centre)     |
 * | world/airport/aircraft/aircraftMaterials.ts      | Airport                     |
 * | world/airport/buildings/structureMaterials.ts    | Airport                     |
 * | world/building/kit/materials.ts                  | Lane 10 (architecture kit)  |
 * | world/building/kit/interiorMaterial.ts           | Lane 10 (architecture kit)  |
 * | world/coast/coastMaterials.ts                    | Districts                   |
 * | world/districtMaterials.ts                       | Districts                   |
 * | world/districts/surfaceMaterial.ts               | Districts                   |
 * | world/homes/laneMaterials.ts                     | Homes                       |
 * | world/landscape/windMaterial.ts                  | Lane 28 (landscape)         |
 * | world/mall/mallMaterials.ts                      | Mall                        |
 * | world/rail/stationMaterials.ts                   | Lane A (city, rail)         |
 * | world/road/roadMaterials.ts                      | Lane 21 (roads)             |
 * | world/vehicle/design/materials.ts                | Lane 19 (vehicles)          |
 * | world/vehicle/materials.ts                       | Lane 19 (vehicles)          |
 */

/** Edge of every shared map, in pixels (MAT-010). */
export const SHARED_MAP_SIZE = 512;

/**
 * The most all the shared maps together may weigh on disk. They are streamed
 * after first load, never part of it, and each is fetched once and reused.
 */
export const SHARED_MAP_BUDGET_BYTES = 3_000_000;

/** Where the shared maps are served from: `<base>/<map>/{grain,normal,rough}.ktx2`. */
export const SHARED_MAP_BASE = '/assets/textures/materials';

export interface SharedMapSource {
  readonly title: string;
  readonly author: string;
  /** The page the licence was read on. */
  readonly url: string;
  readonly licence: 'CC0-1.0' | 'ROOMATE-owned';
}

/**
 * A tiling map set: a greyscale grain stored mid-grey (multiplied, times two,
 * into the material's own colour, so the palette is kept), a normal map and a
 * roughness map, each 512 px KTX2.
 */
export interface SharedMap {
  /** Folder of the three maps, under `SHARED_MAP_BASE` unless `base` says otherwise. */
  readonly folder: string;
  /** A map already baked for another use, shared rather than baked twice. */
  readonly base?: string;
  /** How much surface one repeat covers, in metres. */
  readonly metresPerTile: number;
  readonly normalScale: number;
  readonly source: SharedMapSource;
}

export const SHARED_MAPS = {
  /** One grain for every wood, tinted per species (MAT-004). */
  'wood-grain': {
    folder: 'wood-grain',
    metresPerTile: 1.83,
    normalScale: 0.5,
    source: {
      title: 'Oak Veneer 01',
      author: 'Jenelle van Heerden (Poly Haven)',
      url: 'https://polyhaven.com/a/oak_veneer_01',
      licence: 'CC0-1.0',
    },
  },
  'linen-weave': {
    folder: 'linen-weave',
    metresPerTile: 0.27,
    normalScale: 0.8,
    source: {
      title: 'Rough Linen',
      author: 'colormass, Rico Cilliers (Poly Haven)',
      url: 'https://polyhaven.com/a/rough_linen',
      licence: 'CC0-1.0',
    },
  },
  'wool-knit': {
    folder: 'wool-knit',
    metresPerTile: 0.27,
    normalScale: 0.8,
    source: {
      title: 'Knitted Fleece',
      author: 'colormass, Rico Cilliers (Poly Haven)',
      url: 'https://polyhaven.com/a/knitted_fleece',
      licence: 'CC0-1.0',
    },
  },
  /** Small soft loops and knots with no weave grid, drawn in code. */
  boucle: {
    folder: 'boucle',
    metresPerTile: 0.3,
    normalScale: 1,
    source: {
      title: 'Nubby boucle',
      author: 'EBEN STUDIO for ROOMATE',
      url: 'https://github.com/moderator29/ROOMATE/blob/main/tools/props/surfaces.ts',
      licence: 'ROOMATE-owned',
    },
  },
  leather: {
    folder: 'leather',
    metresPerTile: 0.4,
    normalScale: 0.6,
    source: {
      title: 'Brown Leather',
      author: 'Rob Tuytel (Poly Haven)',
      url: 'https://polyhaven.com/a/brown_leather',
      licence: 'CC0-1.0',
    },
  },
  /** Fine streaks along one axis, drawn in code (MAT-006). */
  brushed: {
    folder: 'brushed',
    metresPerTile: 0.12,
    normalScale: 0.4,
    source: {
      title: 'Brushed metal',
      author: 'EBEN STUDIO for ROOMATE',
      url: 'https://github.com/moderator29/ROOMATE/blob/main/tools/props/surfaces.ts',
      licence: 'ROOMATE-owned',
    },
  },
  /** Faint veins, polished (MAT-007). */
  'marble-veins': {
    folder: 'marble-veins',
    metresPerTile: 1.2,
    normalScale: 0.3,
    source: {
      title: 'Marble 012',
      author: 'ambientCG (Lennart Demes)',
      url: 'https://ambientcg.com/view?id=Marble012',
      licence: 'CC0-1.0',
    },
  },
  terrazzo: {
    folder: 'terrazzo',
    metresPerTile: 2,
    normalScale: 0.4,
    source: {
      title: 'Terrazzo Tiles',
      author: 'Amal Kumar (Poly Haven)',
      url: 'https://polyhaven.com/a/terrazzo_tiles',
      licence: 'CC0-1.0',
    },
  },
  concrete: {
    folder: 'concrete',
    metresPerTile: 2,
    normalScale: 0.6,
    source: {
      title: 'Concrete Floor 01',
      author: 'Rob Tuytel (Poly Haven)',
      url: 'https://polyhaven.com/a/concrete_floor_01',
      licence: 'CC0-1.0',
    },
  },
  /** The street's plaster, already baked by `tools/textures/bake-surfaces.ts`. */
  plaster: {
    folder: 'plaster',
    base: '/assets/textures/surfaces',
    metresPerTile: 3,
    normalScale: 0.6,
    source: {
      title: 'Plaster 001',
      author: 'ambientCG',
      url: 'https://ambientcg.com/view?id=Plaster001',
      licence: 'CC0-1.0',
    },
  },
} as const satisfies Record<string, SharedMap>;

export type SharedMapId = keyof typeof SHARED_MAPS;

/** The folder a shared map's three files are served from. */
export function sharedMapUrl(id: SharedMapId): string {
  const map: SharedMap = SHARED_MAPS[id];
  return `${map.base ?? SHARED_MAP_BASE}/${map.folder}/`;
}

export type MaterialFamily = 'wood' | 'fabric' | 'metal' | 'glass' | 'stone' | 'paint';

/** A soft rim of light on cloth: three.js Physical `sheen` (MAT-005). */
export interface FabricSheen {
  readonly colour: string;
  readonly roughness: number;
}

/**
 * Glass without transmission: a see-through tint whose reflections come from
 * the scene's environment, which is what makes it read as glass.
 */
export interface GlassFinish {
  /** How much of the tint covers what is behind, 0 to 1. */
  readonly opacity: number;
  readonly ior: number;
  /** How bright the environment's reflection is on it. */
  readonly reflection: number;
}

export interface LibraryMaterial {
  readonly label: string;
  readonly family: MaterialFamily;
  readonly model: 'standard' | 'physical';
  /** sRGB. */
  readonly colour: string;
  readonly roughness: number;
  readonly metalness: number;
  readonly map?: SharedMapId;
  readonly sheen?: FabricSheen;
  readonly glass?: GlassFinish;
  /** Where it belongs, so a lane picks the right one. */
  readonly use: string;
}

export const MATERIAL_LIBRARY = {
  // Wood: one grain, tinted per species.
  oak: {
    label: 'Oak',
    family: 'wood',
    model: 'standard',
    colour: '#a98763',
    roughness: 0.45,
    metalness: 0,
    map: 'wood-grain',
    use: 'Floors, cupboards, tables, benches, station timber',
  },
  walnut: {
    label: 'Walnut',
    family: 'wood',
    model: 'standard',
    colour: '#5a4332',
    roughness: 0.6,
    metalness: 0,
    map: 'wood-grain',
    use: 'Better furniture, the penthouse, a desk, picture frames',
  },
  'painted-wood': {
    label: 'Painted wood',
    family: 'paint',
    model: 'standard',
    colour: '#f3efe7',
    roughness: 0.45,
    metalness: 0,
    map: 'wood-grain',
    use: 'Doors, skirting, kitchen fronts; tint it, the grain stays faint',
  },
  'taxi-paint': {
    label: 'Taxi paint',
    family: 'paint',
    model: 'standard',
    colour: '#e0ad2c',
    roughness: 0.35,
    metalness: 0,
    use: 'The one taxi fleet colour, on the flag car too: no emblems, read from the air',
  },
  // Fabric: a weave and a sheen, never plastic.
  linen: {
    label: 'Linen',
    family: 'fabric',
    model: 'physical',
    colour: '#e9e1d3',
    roughness: 0.72,
    metalness: 0,
    map: 'linen-weave',
    sheen: { colour: '#f3ece0', roughness: 0.7 },
    use: 'Sofas, curtains, bedding, cushions, table cloths',
  },
  wool: {
    label: 'Wool',
    family: 'fabric',
    model: 'physical',
    colour: '#9a8a79',
    roughness: 0.62,
    metalness: 0,
    map: 'wool-knit',
    sheen: { colour: '#d9cfc2', roughness: 0.8 },
    use: 'Throws, rugs, armchairs, winter coats',
  },
  boucle: {
    label: 'Boucle',
    family: 'fabric',
    model: 'physical',
    colour: '#d6cab6',
    roughness: 0.89,
    metalness: 0,
    map: 'boucle',
    sheen: { colour: '#fbf6ec', roughness: 0.85 },
    use: 'The luxe sofa, accent chairs, a headboard',
  },
  velvet: {
    label: 'Velvet',
    family: 'fabric',
    model: 'physical',
    colour: '#5f7559',
    roughness: 0.73,
    metalness: 0,
    map: 'linen-weave',
    sheen: { colour: '#b9c9b2', roughness: 0.35 },
    use: 'Lounge chairs, cushions, a dressing stool',
  },
  leather: {
    label: 'Leather',
    family: 'fabric',
    model: 'standard',
    colour: '#5a4332',
    roughness: 0.66,
    metalness: 0,
    map: 'leather',
    use: 'Chairs, bags, a belt, a desk pad',
  },
  // Metal: one brass, one brushed steel, one black (MAT-006).
  brass: {
    label: 'Brass',
    family: 'metal',
    model: 'standard',
    colour: '#c9a46a',
    roughness: 0.3,
    metalness: 1,
    use: 'The brand gold in the world: lamps, handles, rails, taps',
  },
  'brushed-steel': {
    label: 'Brushed steel',
    family: 'metal',
    model: 'standard',
    colour: '#bcbebf',
    roughness: 0.35,
    metalness: 1,
    map: 'brushed',
    use: 'Kitchen kit, appliances, counters, rails',
  },
  'black-steel': {
    label: 'Black steel',
    family: 'metal',
    model: 'standard',
    colour: '#2c2d2e',
    roughness: 0.5,
    metalness: 0.6,
    use: 'Powder-coated frames, lamp bodies, railings, street furniture',
  },
  // Glass: one recipe, its strengths (MAT-003).
  'glass-clear': {
    label: 'Clear glass',
    family: 'glass',
    model: 'physical',
    colour: '#e9f1f3',
    roughness: 0.05,
    metalness: 0,
    glass: { opacity: 0.22, ior: 1.5, reflection: 1 },
    use: 'Windows, a table top, a shower screen, a glass cabinet',
  },
  'glass-shop': {
    label: 'Shop glass',
    family: 'glass',
    model: 'physical',
    colour: '#eef5f6',
    roughness: 0.03,
    metalness: 0,
    glass: { opacity: 0.12, ior: 1.5, reflection: 0.8 },
    use: 'Shop fronts and display cases, so the lit inside reads through',
  },
  'glass-frosted': {
    label: 'Frosted glass',
    family: 'glass',
    model: 'physical',
    colour: '#eef2f2',
    roughness: 0.55,
    metalness: 0,
    glass: { opacity: 0.72, ior: 1.5, reflection: 0.5 },
    use: 'A bathroom door, a partition, a lamp diffuser',
  },
  'glass-tinted': {
    label: 'Tinted glass',
    family: 'glass',
    model: 'physical',
    colour: '#6d6a63',
    roughness: 0.05,
    metalness: 0,
    glass: { opacity: 0.5, ior: 1.5, reflection: 1 },
    use: 'Smoked cabinet doors, car windows, an office tower',
  },
  // Stone: one set at one finish (MAT-007).
  marble: {
    label: 'Marble',
    family: 'stone',
    model: 'standard',
    colour: '#ece8e1',
    roughness: 0.25,
    metalness: 0,
    map: 'marble-veins',
    use: 'Large pale floor tiles, a vanity, a kitchen island top',
  },
  terrazzo: {
    label: 'Terrazzo',
    family: 'stone',
    model: 'standard',
    colour: '#8f7460',
    roughness: 0.23,
    metalness: 0,
    map: 'terrazzo',
    use: 'The airport hall, the mall, a bathroom floor',
  },
  plaster: {
    label: 'Plaster',
    family: 'paint',
    model: 'standard',
    colour: '#f3efe7',
    roughness: 0.9,
    metalness: 0,
    map: 'plaster',
    use: 'Walls and ceilings, inside and out',
  },
  concrete: {
    label: 'Concrete',
    family: 'stone',
    model: 'standard',
    colour: '#a9a59e',
    roughness: 0.53,
    metalness: 0,
    map: 'concrete',
    use: 'Planters, steps, a loft floor, the street',
  },
} as const satisfies Record<string, LibraryMaterial>;

export type LibraryMaterialId = keyof typeof MATERIAL_LIBRARY;

export const isLibraryMaterialId = (value: string): value is LibraryMaterialId =>
  Object.hasOwn(MATERIAL_LIBRARY, value);
