/**
 * The planting library: every plant the world can grow, as data.
 *
 * `docs/design/LANDSCAPE.md` is the design; this is its table. A species is
 * a shape rule (its form), a size range, a palette, where it may grow (the
 * climate bands and the settings), how much ground it needs clear, how it
 * moves in the wind and how far away each level of detail takes over. The
 * client builds the geometry from these numbers (`apps/client/src/world/
 * landscape/`), and the placement rules in `packages/world/src/landscape/`
 * read the clearances, so no tuning number lives in either.
 *
 * Every name is a plant's ordinary common name. Nothing here is a brand.
 */

/** The three climates of `docs/design/WEATHER.md`. */
export type ClimateBand = 'temperate' | 'warm-coast' | 'snowy-north';

/** Where planting goes. Each placement rule names one. */
export type PlantingSetting =
  | 'street'
  | 'residential'
  | 'median'
  | 'verge'
  | 'front-garden'
  | 'estate'
  | 'park'
  | 'forest'
  | 'pool'
  | 'plaza'
  | 'roof-terrace'
  | 'balcony';

/** The shape rule the client builds a species with. */
export type PlantForm =
  | 'broadleaf'
  /** A mature avenue tree: a forked trunk and clumped foliage in one broad dome. */
  | 'canopy'
  | 'conifer'
  | 'palm'
  | 'hedge'
  | 'shrub'
  | 'grass'
  | 'flowers'
  | 'tropical'
  | 'green-wall';

export type SpeciesId =
  | 'street-plane'
  | 'avenue-lime'
  | 'avenue-oak'
  | 'field-maple'
  | 'young-birch'
  | 'flowering-cherry'
  | 'scots-pine'
  | 'snow-spruce'
  | 'windmill-palm'
  | 'date-palm'
  | 'box-hedge'
  | 'laurel-hedge'
  | 'round-box'
  | 'hydrangea'
  | 'lavender'
  | 'feather-grass'
  | 'fountain-grass'
  | 'bed-flowers'
  | 'paddle-plant'
  | 'ivy-wall';

/** How a plant moves. Metres are at the top of the plant in a full gale. */
export interface WindResponse {
  /** How far the whole plant leans over, at its top. */
  readonly sway: number;
  /** How far a leaf card shivers on its own. */
  readonly flutter: number;
  /** How quickly it rocks, in cycles per second at wind 1. */
  readonly rate: number;
}

/** Distances, in metres from the viewer, at which each tier stops. */
export interface PlantLod {
  /** Full geometry inside this. */
  readonly near: number;
  /** Fewer, larger cards out to this. */
  readonly mid: number;
  /** A baked impostor card out to this; nothing beyond. */
  readonly far: number;
}

export interface SpeciesDef {
  readonly id: SpeciesId;
  readonly name: string;
  readonly form: PlantForm;
  /** Metres, ground to top, smallest and largest a planted one grows. */
  readonly height: readonly [number, number];
  /** Metres across the crown (or the hedge's depth), smallest and largest. */
  readonly spread: readonly [number, number];
  /** Share of the height that is clear trunk, for a tree. */
  readonly clearStem: number;
  readonly trunkRadius: number;
  readonly leaf: readonly string[];
  readonly bark: string;
  /** Blossom or flower colour, if it flowers. */
  readonly flower?: string;
  readonly bands: readonly ClimateBand[];
  readonly settings: readonly PlantingSetting[];
  /**
   * Radius at ground level that must be clear of roads, doors and walls: the
   * trunk and its pit, or the root ball of a shrub.
   */
  readonly clearance: number;
  /** A raccoon cannot walk through it. */
  readonly solid: boolean;
  readonly wind: WindResponse;
  readonly lod: PlantLod;
}

const TREE_LOD: PlantLod = { near: 38, mid: 95, far: 320 };
const PALM_LOD: PlantLod = { near: 40, mid: 100, far: 320 };
const LOW_LOD: PlantLod = { near: 26, mid: 60, far: 140 };
const HEDGE_LOD: PlantLod = { near: 32, mid: 90, far: 200 };

export const SPECIES: Readonly<Record<SpeciesId, SpeciesDef>> = {
  /* The leafy suburb reference's old street trees: tall, wide and dense
     enough that the crowns of both verges nearly meet over the lane. */
  'avenue-lime': {
    id: 'avenue-lime',
    name: 'Avenue lime',
    form: 'canopy',
    height: [12, 15],
    spread: [10, 12.5],
    clearStem: 0.3,
    trunkRadius: 0.26,
    leaf: ['#4f7a33', '#5b8638', '#466f2e', '#62903f'],
    bark: '#8a8174',
    bands: ['temperate'],
    settings: ['street', 'residential', 'park'],
    clearance: 0.9,
    solid: true,
    wind: { sway: 0.3, flutter: 0.07, rate: 0.26 },
    lod: { near: 48, mid: 120, far: 360 },
  },
  'avenue-oak': {
    id: 'avenue-oak',
    name: 'Avenue oak',
    form: 'canopy',
    height: [11, 14],
    spread: [11, 13.5],
    clearStem: 0.26,
    trunkRadius: 0.3,
    leaf: ['#4a6f2f', '#557c34', '#3f632a', '#5d853a'],
    bark: '#7a7166',
    bands: ['temperate'],
    settings: ['street', 'residential', 'park'],
    clearance: 1,
    solid: true,
    wind: { sway: 0.25, flutter: 0.06, rate: 0.22 },
    lod: { near: 48, mid: 120, far: 360 },
  },
  'street-plane': {
    id: 'street-plane',
    name: 'Street plane',
    form: 'broadleaf',
    height: [7.5, 10],
    spread: [5, 6.5],
    clearStem: 0.36,
    trunkRadius: 0.17,
    leaf: ['#5f8a3c', '#6b9444', '#577f37'],
    bark: '#8c8270',
    bands: ['temperate', 'warm-coast'],
    settings: ['street', 'median', 'park', 'plaza'],
    clearance: 0.75,
    solid: true,
    wind: { sway: 0.35, flutter: 0.08, rate: 0.32 },
    lod: TREE_LOD,
  },
  'field-maple': {
    id: 'field-maple',
    name: 'Field maple',
    form: 'broadleaf',
    height: [5.5, 7.5],
    spread: [4, 5.2],
    clearStem: 0.32,
    trunkRadius: 0.13,
    leaf: ['#6e9a45', '#7aa24c', '#5e8a3d'],
    bark: '#6f6457',
    bands: ['temperate', 'snowy-north'],
    settings: ['residential', 'street', 'front-garden', 'estate', 'park', 'forest'],
    clearance: 0.6,
    solid: true,
    wind: { sway: 0.4, flutter: 0.09, rate: 0.38 },
    lod: TREE_LOD,
  },
  'young-birch': {
    id: 'young-birch',
    name: 'Young birch',
    form: 'broadleaf',
    height: [4.2, 6],
    spread: [2.2, 3],
    clearStem: 0.38,
    trunkRadius: 0.07,
    leaf: ['#86ad55', '#7ba24b', '#92b860'],
    bark: '#ddd8cc',
    bands: ['temperate', 'snowy-north'],
    settings: ['residential', 'front-garden', 'estate', 'verge', 'roof-terrace', 'park', 'forest'],
    clearance: 0.4,
    solid: true,
    wind: { sway: 0.5, flutter: 0.12, rate: 0.5 },
    lod: TREE_LOD,
  },
  'flowering-cherry': {
    id: 'flowering-cherry',
    name: 'Flowering cherry',
    form: 'broadleaf',
    height: [4, 5.5],
    spread: [3.6, 4.6],
    clearStem: 0.3,
    trunkRadius: 0.11,
    leaf: ['#6c8f44', '#78994a'],
    bark: '#5d4a42',
    flower: '#f2c6d2',
    bands: ['temperate', 'warm-coast'],
    settings: ['residential', 'front-garden', 'estate', 'park', 'plaza'],
    clearance: 0.5,
    solid: true,
    wind: { sway: 0.32, flutter: 0.1, rate: 0.42 },
    lod: TREE_LOD,
  },
  'scots-pine': {
    id: 'scots-pine',
    name: 'Scots pine',
    form: 'conifer',
    height: [8, 12],
    spread: [3.4, 4.6],
    clearStem: 0.42,
    trunkRadius: 0.16,
    leaf: ['#3f5f3a', '#47693f', '#3a5735'],
    bark: '#8a5a3c',
    bands: ['temperate', 'snowy-north'],
    settings: ['park', 'estate', 'forest', 'street'],
    clearance: 0.7,
    solid: true,
    wind: { sway: 0.28, flutter: 0.03, rate: 0.28 },
    lod: TREE_LOD,
  },
  'snow-spruce': {
    id: 'snow-spruce',
    name: 'Spruce',
    form: 'conifer',
    height: [6, 10],
    spread: [3, 4],
    clearStem: 0.06,
    trunkRadius: 0.13,
    leaf: ['#2f4d33', '#35553a', '#2b4630'],
    bark: '#5a4332',
    bands: ['snowy-north', 'temperate'],
    settings: ['residential', 'park', 'estate', 'forest', 'front-garden'],
    clearance: 0.9,
    solid: true,
    wind: { sway: 0.2, flutter: 0.02, rate: 0.3 },
    lod: TREE_LOD,
  },
  'windmill-palm': {
    id: 'windmill-palm',
    name: 'Windmill palm',
    form: 'palm',
    height: [3.4, 5],
    spread: [2.4, 3.2],
    clearStem: 0.78,
    trunkRadius: 0.12,
    leaf: ['#4f7a3a', '#58843f'],
    bark: '#6b5440',
    bands: ['temperate', 'warm-coast'],
    settings: ['residential', 'plaza', 'pool', 'front-garden', 'roof-terrace', 'street'],
    clearance: 0.45,
    solid: true,
    wind: { sway: 0.3, flutter: 0.14, rate: 0.45 },
    lod: PALM_LOD,
  },
  'date-palm': {
    id: 'date-palm',
    name: 'Date palm',
    form: 'palm',
    height: [7, 10.5],
    spread: [5, 6.5],
    clearStem: 0.82,
    trunkRadius: 0.24,
    leaf: ['#6b8f45', '#5d8240', '#77994c'],
    bark: '#9a8064',
    bands: ['warm-coast'],
    settings: ['residential', 'street', 'median', 'pool', 'plaza', 'estate'],
    clearance: 0.8,
    solid: true,
    wind: { sway: 0.45, flutter: 0.16, rate: 0.3 },
    lod: PALM_LOD,
  },
  'box-hedge': {
    id: 'box-hedge',
    name: 'Clipped box hedge',
    form: 'hedge',
    height: [0.8, 1.1],
    spread: [0.7, 0.9],
    clearStem: 0,
    trunkRadius: 0,
    leaf: ['#4d7536', '#557d3a', '#47702f'],
    bark: '#3b4a2c',
    bands: ['temperate', 'warm-coast', 'snowy-north'],
    settings: ['front-garden', 'estate', 'plaza', 'pool', 'roof-terrace'],
    clearance: 0.4,
    solid: true,
    wind: { sway: 0.01, flutter: 0.03, rate: 0.6 },
    lod: HEDGE_LOD,
  },
  'laurel-hedge': {
    id: 'laurel-hedge',
    name: 'Laurel hedge',
    form: 'hedge',
    height: [1.5, 1.9],
    spread: [1, 1.3],
    clearStem: 0,
    trunkRadius: 0,
    leaf: ['#41692f', '#4a7535', '#3a6029'],
    bark: '#33422a',
    bands: ['temperate', 'warm-coast'],
    settings: ['front-garden', 'estate', 'pool', 'park'],
    clearance: 0.6,
    solid: true,
    wind: { sway: 0.02, flutter: 0.04, rate: 0.5 },
    lod: HEDGE_LOD,
  },
  'round-box': {
    id: 'round-box',
    name: 'Clipped ball',
    form: 'shrub',
    height: [0.6, 0.95],
    spread: [0.7, 1],
    clearStem: 0,
    trunkRadius: 0,
    leaf: ['#4f7838', '#5a843f'],
    bark: '#3b4a2c',
    bands: ['temperate', 'warm-coast', 'snowy-north'],
    settings: ['front-garden', 'estate', 'plaza', 'roof-terrace', 'balcony', 'pool', 'verge'],
    clearance: 0.4,
    solid: false,
    wind: { sway: 0.02, flutter: 0.04, rate: 0.6 },
    lod: LOW_LOD,
  },
  hydrangea: {
    id: 'hydrangea',
    name: 'Flowering shrub',
    form: 'shrub',
    height: [0.9, 1.3],
    spread: [1, 1.4],
    clearStem: 0,
    trunkRadius: 0,
    leaf: ['#5d8a3f', '#689447'],
    bark: '#3b4a2c',
    flower: '#c9d4f2',
    bands: ['temperate', 'warm-coast'],
    settings: ['front-garden', 'estate', 'park', 'verge'],
    clearance: 0.5,
    solid: false,
    wind: { sway: 0.05, flutter: 0.07, rate: 0.55 },
    lod: LOW_LOD,
  },
  lavender: {
    id: 'lavender',
    name: 'Lavender',
    form: 'flowers',
    height: [0.45, 0.65],
    spread: [0.6, 0.85],
    clearStem: 0,
    trunkRadius: 0,
    leaf: ['#7f9a78', '#8aa483'],
    bark: '#55654c',
    flower: '#8e7cc8',
    bands: ['temperate', 'warm-coast'],
    settings: ['verge', 'front-garden', 'estate', 'plaza', 'roof-terrace', 'balcony', 'median'],
    clearance: 0.3,
    solid: false,
    wind: { sway: 0.06, flutter: 0.08, rate: 0.8 },
    lod: LOW_LOD,
  },
  'feather-grass': {
    id: 'feather-grass',
    name: 'Feather grass',
    form: 'grass',
    height: [0.6, 0.95],
    spread: [0.55, 0.8],
    clearStem: 0,
    trunkRadius: 0,
    leaf: ['#b8ad84', '#c4b78c', '#a99f78'],
    bark: '#7d7a5a',
    bands: ['temperate', 'warm-coast', 'snowy-north'],
    settings: ['verge', 'median', 'front-garden', 'estate', 'roof-terrace', 'plaza'],
    clearance: 0.25,
    solid: false,
    wind: { sway: 0.16, flutter: 0.06, rate: 0.9 },
    lod: LOW_LOD,
  },
  'fountain-grass': {
    id: 'fountain-grass',
    name: 'Fountain grass',
    form: 'grass',
    height: [0.5, 0.8],
    spread: [0.6, 0.9],
    clearStem: 0,
    trunkRadius: 0,
    leaf: ['#7f9455', '#8b9e5e'],
    bark: '#6a7448',
    bands: ['warm-coast', 'temperate'],
    settings: ['verge', 'median', 'pool', 'front-garden', 'estate', 'balcony'],
    clearance: 0.25,
    solid: false,
    wind: { sway: 0.14, flutter: 0.06, rate: 0.85 },
    lod: LOW_LOD,
  },
  'bed-flowers': {
    id: 'bed-flowers',
    name: 'Bedding flowers',
    form: 'flowers',
    height: [0.3, 0.45],
    spread: [0.5, 0.7],
    clearStem: 0,
    trunkRadius: 0,
    leaf: ['#5e8a3e', '#679345'],
    bark: '#4a6233',
    flower: '#e8e2d2',
    bands: ['temperate', 'warm-coast'],
    settings: ['front-garden', 'plaza', 'park', 'balcony', 'verge'],
    clearance: 0.25,
    solid: false,
    wind: { sway: 0.04, flutter: 0.06, rate: 0.9 },
    lod: LOW_LOD,
  },
  'paddle-plant': {
    id: 'paddle-plant',
    name: 'Paddle plant',
    form: 'tropical',
    height: [1.2, 2],
    spread: [1.2, 1.8],
    clearStem: 0,
    trunkRadius: 0,
    leaf: ['#4e8a3e', '#5a9846', '#467d37'],
    bark: '#4c6a35',
    bands: ['warm-coast', 'temperate'],
    settings: ['pool', 'roof-terrace', 'plaza', 'estate', 'balcony'],
    clearance: 0.5,
    solid: false,
    wind: { sway: 0.08, flutter: 0.1, rate: 0.6 },
    lod: LOW_LOD,
  },
  'ivy-wall': {
    id: 'ivy-wall',
    name: 'Green wall',
    form: 'green-wall',
    height: [2.4, 3],
    spread: [0.25, 0.35],
    clearStem: 0,
    trunkRadius: 0,
    leaf: ['#3f6a2f', '#487535', '#365f29'],
    bark: '#3a3f30',
    bands: ['temperate', 'warm-coast'],
    settings: ['plaza', 'roof-terrace', 'estate', 'front-garden'],
    clearance: 0,
    solid: false,
    wind: { sway: 0, flutter: 0.03, rate: 0.6 },
    lod: HEDGE_LOD,
  },
};

export const SPECIES_IDS = Object.keys(SPECIES) as readonly SpeciesId[];

export function speciesOf(id: SpeciesId): SpeciesDef {
  return SPECIES[id];
}

/** Hedges and green walls run along a line; everything else stands at a point. */
export function isLinear(form: PlantForm): boolean {
  return form === 'hedge' || form === 'green-wall';
}
