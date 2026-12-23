/**
 * The interior kit's styles: what the walls, trim, window frames and floors
 * of an interior are made of.
 *
 * Homes follow the ROOMATE architecture (`docs/BUILD-FLOW.md` ruling 1,
 * `ref-modern-duplex-street.jpg`) carried inside: warm white plaster, a
 * charcoal accent where the outside has its stone base, black-framed glass,
 * oak underfoot and porcelain in the wet rooms. The clinic is the same
 * family made for cleaning: pale walls, a timber-look feature panel, a
 * bumper rail where a trolley would hit, and seamless vinyl.
 *
 * Every colour here is a new one for the scene only where it replaces an
 * old one on the same surface, so the kit adds looks, not draw calls.
 */

import type { FloorKind, FloorSurface, InteriorStyleId, WallFinish } from '../apartment/types.js';
import { KIT_COLOURS } from './kit.js';
import { MATERIAL_LIBRARY } from '../materials/library.js';
import type { PbrSetId } from '../render/look.js';

/** How a floor material is drawn: its colours, its pattern and its sheen. */
export interface FloorSurfaceDef {
  /** The mean colour. */
  readonly base: string;
  /** The darker colour the grain, the seams or the flecks are drawn in. */
  readonly detail: string;
  /**
   * `planks`: boards with staggered end joints. `tiles`: square tiles in a
   * grout. `flecks`: terrazzo. `cloud`: a trowelled or poured sheet.
   */
  readonly pattern: 'planks' | 'tiles' | 'checks' | 'flecks' | 'cloud';
  /** One board's width and length, or one tile's side, in metres. */
  readonly module: readonly [number, number];
  /** How much the colour wanders board to board or across the sheet, 0..1. */
  readonly variation: number;
  /** 0 is a mirror, 1 is chalk. */
  readonly roughness: number;
  /**
   * A real CC0 texture set (`INTERIOR_TEXTURES`), drawn in place of the
   * generated pattern once it has loaded.
   */
  readonly pbr?: InteriorTextureId;
  /**
   * A baked ambientCG set (`PBR_SETS`, the render foundation), worn over
   * everything else once it has arrived: colour, normal and packed ORM.
   */
  readonly set?: PbrSetId;
}

/**
 * The interiors' real surfaces (`tools/textures/bake-interior.ts`, Poly
 * Haven CC0): a light wide-plank oak and a warm stone underfoot, a plaster
 * with tooth on the walls and vertical oak slats for the feature wall.
 * The founder rejected the flat's flat colours on 15 December
 * (`docs/HIGH-GEN-UPGRADE.md`); these are what ref 16 is made of.
 */
export const INTERIOR_TEXTURES = {
  'oak-floor': { metres: 1.6, grain: false },
  'stone-floor': { metres: 2.4, grain: false },
  plaster: { metres: 2.2, grain: true },
  'oak-slats': { metres: 1.2, grain: false },
  /* The rebuilt home's surfaces (`tools/textures/bake-home.ts`). */
  'old-brick': { metres: 1.4, grain: false },
  timber: { metres: 1.1, grain: true },
  velvet: { metres: 0.55, grain: true },
  leather: { metres: 0.7, grain: true },
} as const;

export type InteriorTextureId = keyof typeof INTERIOR_TEXTURES;

/** Where an interior texture set's maps are served from. */
export function interiorTextureUrl(
  id: InteriorTextureId,
  map: 'color' | 'normal' | 'rough',
): string {
  return `/assets/textures/interior/${id}/${map}.webp`;
}

export const FLOOR_SURFACES: Readonly<Record<FloorSurface, FloorSurfaceDef>> = {
  oak: {
    /* The one oak (`MATERIAL_LIBRARY.oak`): the kit's furniture wood, laid as boards. */
    base: MATERIAL_LIBRARY.oak.colour,
    detail: '#7d5a3a',
    pattern: 'planks',
    module: [0.2, 1],
    variation: 0.14,
    roughness: MATERIAL_LIBRARY.oak.roughness,
    pbr: 'oak-floor',
    set: 'oak-boards',
  },
  'oak-wide': {
    /* Loft 3B's boards: the one oak again, wide and long, its joints barely a shade. */
    base: MATERIAL_LIBRARY.oak.colour,
    detail: '#a98a66',
    pattern: 'planks',
    module: [0.25, 2],
    variation: 0.07,
    roughness: MATERIAL_LIBRARY.oak.roughness,
    set: 'oak-wide',
  },
  checks: {
    /* The loft kitchen's: big stone squares, cream and slate, worn by more feet than one flat's. */
    base: '#dccfb4',
    detail: '#5d7072',
    pattern: 'checks',
    module: [0.42, 0.42],
    variation: 0.06,
    roughness: 0.42,
  },
  walnut: {
    base: '#6f4b34',
    detail: '#45291a',
    pattern: 'planks',
    module: [0.17, 1.2],
    variation: 0.12,
    roughness: 0.5,
    set: 'oak-warm',
  },
  porcelain: {
    base: '#d6d2ca',
    detail: '#aaa59b',
    pattern: 'tiles',
    module: [0.6, 0.6],
    variation: 0.05,
    roughness: 0.32,
    pbr: 'stone-floor',
    set: 'travertine',
  },
  terrazzo: {
    base: '#d9d3c9',
    detail: '#8e8578',
    pattern: 'flecks',
    module: [0.04, 0.04],
    variation: 0.06,
    roughness: 0.38,
  },
  concrete: {
    base: '#a19e98',
    detail: '#7f7c77',
    pattern: 'cloud',
    module: [1.6, 1.6],
    variation: 0.1,
    roughness: 0.62,
  },
  vinyl: {
    base: '#cdd5d2',
    detail: '#a9b4b0',
    pattern: 'flecks',
    module: [0.03, 0.03],
    variation: 0.04,
    roughness: 0.42,
  },
  flagstone: {
    /* A market's: big slabs, no two the same grey, worn by a hundred years of boots. */
    base: '#a39a8a',
    detail: '#5f594f',
    pattern: 'tiles',
    module: [0.8, 0.8],
    variation: 0.2,
    roughness: 0.7,
  },
  'hotel-tile': {
    /* An old lobby's: ivory and bottle green, laid large. */
    base: '#e6dcc4',
    detail: '#3f5f59',
    pattern: 'checks',
    module: [0.62, 0.62],
    variation: 0.05,
    roughness: 0.36,
  },
  'polished-dark': {
    /* A car gallery's: dark concrete polished until it shines. */
    base: '#4a4f55',
    detail: '#3a3e44',
    pattern: 'cloud',
    module: [1.8, 1.8],
    variation: 0.12,
    roughness: 0.3,
  },
  terracotta: {
    base: '#b9785a',
    detail: '#e0c9ab',
    pattern: 'tiles',
    module: [0.4, 0.4],
    variation: 0.13,
    roughness: 0.55,
  },
};

export interface InteriorStyle {
  readonly id: InteriorStyleId;
  /** Plaster: every wall face that is not a feature wall. */
  readonly wall: string;
  /** The accent wall, for a wall marked `feature`. */
  readonly feature: string;
  /** Skirting and door linings. */
  readonly trim: string;
  /** Window frames and mullions. */
  readonly frame: string;
  /** Window curtains. */
  readonly curtain: string;
  /** Curtain tracks, rails and brackets. */
  readonly metal: string;
  /** The underside of the ceiling, and the slab seen in section. */
  readonly ceiling: string;
  /** What each `floor` kind is laid in, unless a room names its own `surface`. */
  readonly floors: Readonly<Record<FloorKind, FloorSurface>>;
  /** A bumper rail standing proud of the wall, where a trolley would hit. */
  readonly bumper?: { readonly at: number; readonly colour: string };
}

export const INTERIOR_STYLES: Readonly<Record<InteriorStyleId, InteriorStyle>> = {
  'modern-home': {
    id: 'modern-home',
    wall: '#ece6dc',
    /* Multiplied into the oak slats: a touch of warmth, not a paint. */
    feature: '#f4e9da',
    trim: '#34373a',
    frame: '#26282b',
    curtain: '#e4dccd',
    metal: '#3a3c3f',
    ceiling: '#f2eee7',
    floors: { board: 'oak', tile: 'porcelain', stone: 'terrazzo', asphalt: 'concrete' },
  },
  clinical: {
    id: 'clinical',
    wall: '#e9ecea',
    feature: '#b38d64',
    trim: '#9aa1a5',
    frame: '#2b2e31',
    curtain: '#cfe0db',
    metal: '#9aa1a5',
    ceiling: '#f4f5f3',
    floors: { board: 'vinyl', tile: 'vinyl', stone: 'terrazzo', asphalt: 'concrete' },
    bumper: { at: 0.92, colour: '#c3c9cc' },
  },
  grocer: {
    id: 'grocer',
    wall: '#c3cdb0',
    feature: '#f4e9da',
    trim: '#4b5a42',
    frame: '#2f3a2b',
    curtain: '#e4dccd',
    metal: '#3a3c3f',
    ceiling: '#f2eee7',
    floors: { board: 'oak', tile: 'checks', stone: 'terrazzo', asphalt: 'concrete' },
  },
  hall: {
    id: 'hall',
    wall: '#e2d8c6',
    feature: '#f4e9da',
    trim: '#3b3f42',
    frame: '#26282b',
    curtain: '#e4dccd',
    metal: '#3a3c3f',
    ceiling: '#f2eee7',
    floors: { board: 'oak', tile: 'porcelain', stone: 'terrazzo', asphalt: 'concrete' },
  },
  bar: {
    id: 'bar',
    wall: '#5d4a52',
    feature: '#d8b48c',
    trim: '#2c2427',
    frame: '#1f1b1d',
    curtain: '#7a3f44',
    metal: '#a98a52',
    ceiling: '#f2eee7',
    floors: { board: 'walnut', tile: 'checks', stone: 'terrazzo', asphalt: 'concrete' },
  },
  hotel: {
    id: 'hotel',
    wall: '#d9cdb9',
    feature: '#e0bf98',
    trim: '#5a4636',
    frame: '#2b2622',
    curtain: '#a5533f',
    metal: '#a98a52',
    ceiling: '#f2eee7',
    floors: { board: 'walnut', tile: 'terrazzo', stone: 'terrazzo', asphalt: 'concrete' },
  },
  showroom: {
    id: 'showroom',
    wall: '#dfe1e1',
    feature: '#d8c2a4',
    trim: '#2f3335',
    frame: '#1f2224',
    curtain: '#cfd3d4',
    metal: '#3a3c3f',
    ceiling: '#f2eee7',
    floors: { board: 'oak', tile: 'concrete', stone: 'terrazzo', asphalt: 'concrete' },
  },
};

/** The floor a room is laid in, on a style. */
export function floorSurfaceOf(
  style: InteriorStyle,
  room: { readonly floor: FloorKind; readonly surface?: FloorSurface },
): FloorSurface {
  return room.surface ?? style.floors[room.floor];
}

/** A style's walls as a wall finish: one plaster colour, a slim skirting, no rail. */
export function styleFinish(style: InteriorStyle, feature = false): WallFinish {
  const plaster = feature ? style.feature : style.wall;
  return {
    lower: plaster,
    upper: plaster,
    trim: style.trim,
    dado: 0,
    grooves: false,
    plain: true,
    texture: feature ? 'oak-slats' : 'plaster',
    ...(style.bumper === undefined ? {} : { bumper: style.bumper }),
  };
}

/**
 * A per-interior recolouring: every part drawn in a key colour is drawn in
 * its value instead. Prop builders keep one house palette; an interior's
 * look comes from swapping it, so a studio and a villa can share every
 * builder and still look like two homes.
 */
export type MaterialSwap = Readonly<Record<string, string>>;

/** The colour a part is drawn in, through a swap. */
export function swapColour(swap: MaterialSwap, colour: string): string {
  return swap[colour] ?? colour;
}

/** What a kit style swaps by itself: its window frames, curtains and metal. */
export function styleSwap(style: InteriorStyle): MaterialSwap {
  return {
    [KIT_COLOURS.frame]: style.frame,
    [KIT_COLOURS.curtain]: style.curtain,
    [KIT_COLOURS.metal]: style.metal,
  };
}
