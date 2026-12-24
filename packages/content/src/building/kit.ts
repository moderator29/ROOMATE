/**
 * The building kit, version 1: every building in the city is data of this
 * shape.
 *
 * Lane 10, 14 December 2026. The founder's image 2
 * (`docs/refs/benchmark/2026-12-14-high-gen/ref-modern-duplex-street.jpg`)
 * is the ROOMATE architecture: flat roofs with a thin dark parapet, cream or
 * timber-look cladding over a charcoal stone base, big black-framed windows
 * with real glass, glass balconies, cantilevered upper storeys, hedges, lawns,
 * concrete driveways and garages. `docs/BUILD-FLOW.md` ruling 2 sets the
 * heights: 3.0 m a residential storey, 3.5 m an office one, 4.5 m a shop
 * ground floor.
 *
 * A building is a handful of **volumes** (boxes of storeys), each with a
 * **facade** of bays per face, a **roof** with its rooftop items, and a
 * **lot** around it. `packages/world/src/building` turns that into parts,
 * collision shells, door anchors, garage slots and sign slots; the client
 * draws the parts. Nothing in this file knows about three.js.
 *
 * Building-local metres throughout: the origin is the middle of the lot's
 * street edge, +x runs along the street to the right as seen from the road,
 * +z points out of the lot towards the road, and y is up from the pavement.
 */

import type { VerticalDef } from './vertical.js';
import { MATERIAL_LIBRARY } from '../materials/library.js';

/** What a storey is for. It sets the storey's height and what is seen through its glass. */
export type StoreyUse =
  | 'residential'
  | 'office'
  | 'shop'
  | 'lobby'
  | 'parking'
  | 'plant'
  /** A stair and lift core: a car park's, a block's. */
  | 'core';

/**
 * Floor-to-floor heights in metres. `docs/BUILD-FLOW.md` ruling 2 for the
 * first three; a lobby is a shop-height ground floor, a car-park deck is a
 * low storey, a rooftop plant level is a tall screened one.
 */
export const STOREY_HEIGHT: Readonly<Record<StoreyUse, number>> = {
  residential: 3.0,
  office: 3.5,
  shop: 4.5,
  lobby: 4.5,
  parking: 3.0,
  plant: 4.0,
  core: 3.0,
};

/**
 * Openings and the human-scale numbers they are cut to.
 *
 * Provisional: Lane 3 owns `packages/content/src/world/scale.ts` (agreed with
 * Lane 10). Until it is published the brief's figures stand: a door 2.2 m, a
 * ceiling 2.8 m. When the scale table lands these read from it.
 */
export const OPENING = {
  /** A door leaf, clear height. */
  doorHeight: 2.2,
  doorWidth: 1.0,
  /** Floor to ceiling inside a home. Storey 3.0 minus the slab. */
  ceiling: 2.8,
  /** Structural slab between storeys, seen as the band a facade is cut around. */
  slab: 0.3,
  /** Windowsill above the floor of its storey. */
  sill: 0.85,
  /** Window head below the ceiling: the lintel. */
  lintel: 0.25,
  /** A garage door, clear height. */
  garageHeight: 2.4,
  /** How far glass sits behind the outer face of the wall. */
  glassSetback: 0.14,
  /** Wall thickness of every facade panel. */
  wall: 0.3,
  /** A glass balustrade's height above its floor. */
  balustrade: 1.05,
  /** How far a balcony slab stands out from the wall. */
  balconyDepth: 1.5,
  /** The car-park upstand: the solid wall a car bumper meets. */
  upstand: 1.1,
} as const;

/**
 * A CC0 texture set the facade finishes are drawn with. Baked by
 * `tools/textures/bake-building.ts` into a luminance grain, a normal map and
 * a roughness map, so one set serves many tints. Each is logged in
 * `ASSETS.csv`.
 */
export interface FacadeSet {
  /** The Poly Haven asset id. */
  readonly source: string;
  readonly author: string;
  /** How many metres of wall one repeat of the texture covers. From the asset page. */
  readonly metresPerTile: number;
  /** How hard the normal map pushes. */
  readonly normalScale: number;
  /** One board or course, metres, and whether boards run across the wall or up it: each gets its own slight tone. */
  readonly board: number;
  readonly boards: 'across' | 'up';
}

export const FACADE_SETS = {
  /** Fine horizontal panels: the cream cladding of image 2. */
  cladding: {
    source: 'exterior_wall_cladding_03',
    author: 'Charlotte Baglioni',
    metresPerTile: 1.96,
    normalScale: 0.7,
    board: 0.196,
    boards: 'across',
  },
  /** Split-face stone in horizontal courses: the charcoal base of image 2. */
  stone: {
    source: 'granite_wall',
    author: 'Dimitrios Savva',
    metresPerTile: 1.9,
    normalScale: 1.0,
    board: 0.38,
    boards: 'across',
  },
  /** Smooth cast concrete: parapets, slabs, driveways, decks, the car park. */
  concrete: {
    source: 'concrete_wall_008',
    author: 'Charlotte Baglioni, Dario Barresi',
    metresPerTile: 2.71,
    normalScale: 0.5,
    board: 1.2,
    boards: 'across',
  },
  /** Vertical boards: timber-look cladding. */
  timber: {
    source: 'wood_planks_grey',
    author: 'Rob Tuytel',
    metresPerTile: 1.5,
    normalScale: 0.8,
    board: 0.188,
    boards: 'up',
  },
} as const satisfies Readonly<Record<string, FacadeSet>>;

export type FacadeSetId = keyof typeof FACADE_SETS;

/**
 * The shader families the client draws. One draw call per family in view,
 * however many buildings: a finish is a family plus a tint.
 */
export type KitFamily =
  | FacadeSetId
  /** Smooth painted or powder-coated surfaces with no texture. */
  | 'plain'
  /** Dark frames, parapet coping, door leaves: powder-coated metal. */
  | 'metal'
  /** Brushed steel: rails, posts, the antenna mast. */
  | 'steel'
  /** Reflective glazing, drawn over the interior. */
  | 'glass'
  /** The rooms behind the glass, drawn by interior mapping. */
  | 'interior'
  /** Clipped hedge. */
  | 'hedge'
  /** A tree's crown. */
  | 'foliage'
  /** Grass. */
  | 'lawn'
  /** Road and deck paint, lit strips. */
  | 'paint'
  /** Anything that gives light: lamp heads, ceiling strips. */
  | 'lamp'
  /** Pool water. */
  | 'water'
  /** A whole building at distance: walls with a window grid drawn on. */
  | 'far';

export interface Finish {
  readonly family: KitFamily;
  /** The tint the family's grain is multiplied into. */
  readonly tint: string;
}

/**
 * Every finish a building may be clad in. Tints match image 2: a warm cream
 * board, charcoal stone, near-black frames; and the skyline references for
 * the towers: blue-grey glass, pale stone.
 */
export const FINISHES = {
  'cladding-cream': { family: 'cladding', tint: '#d6cfc3' },
  'cladding-sand': { family: 'cladding', tint: '#cdc2b0' },
  'cladding-white': { family: 'cladding', tint: '#eeebe4' },
  'cladding-graphite': { family: 'cladding', tint: '#4a4b4d' },
  'timber-honey': { family: 'timber', tint: '#c49a6c' },
  'timber-ash': { family: 'timber', tint: '#b8a58c' },
  'stone-charcoal': { family: 'stone', tint: '#56585c' },
  'stone-graphite': { family: 'stone', tint: '#3f4144' },
  'stone-pale': { family: 'stone', tint: '#c9c2b4' },
  'concrete-pale': { family: 'concrete', tint: '#cfccc6' },
  'concrete-grey': { family: 'concrete', tint: '#a3a19c' },
  'concrete-dark': { family: 'concrete', tint: '#6e6d6a' },
  'render-white': { family: 'plain', tint: '#ecebe6' },
  'render-warm': { family: 'plain', tint: '#e2d8c8' },
  'metal-black': { family: 'metal', tint: '#1d1f22' },
  'metal-graphite': { family: 'metal', tint: '#3a3d42' },
  'metal-bronze': { family: 'metal', tint: '#4b3f33' },
  'garage-door': { family: 'metal', tint: '#3b3e42' },
  steel: { family: 'steel', tint: MATERIAL_LIBRARY['brushed-steel'].colour },
  'metal-pale': { family: 'steel', tint: '#cdd2d6' },
  glass: { family: 'glass', tint: '#9fb4c0' },
  'glass-dark': { family: 'glass', tint: '#4f6572' },
  spandrel: { family: 'metal', tint: '#2a3440' },
  'glass-far': { family: 'glass', tint: '#6f8393' },
  hedge: { family: 'hedge', tint: '#4f7a3a' },
  'green-wall': { family: 'hedge', tint: '#5a8a3c' },
  foliage: { family: 'foliage', tint: '#5f8a42' },
  'foliage-dark': { family: 'foliage', tint: '#3f6230' },
  bark: { family: 'timber', tint: '#5a4636' },
  lawn: { family: 'lawn', tint: '#6f9650' },
  mulch: { family: 'plain', tint: '#4a3b2f' },
  'paint-white': { family: 'paint', tint: '#e9e9e4' },
  'paint-yellow': { family: 'paint', tint: '#d9b545' },
  lamp: { family: 'lamp', tint: '#fff1d6' },
  /* The way out, over a fire door. */
  'exit-green': { family: 'lamp', tint: '#12a150' },
  /* Nightlife light bands: lit cornices and storeys of light (Lane 13). */
  'neon-amber': { family: 'lamp', tint: '#ffb35a' },
  'neon-violet': { family: 'lamp', tint: '#b97cff' },
  'neon-cyan': { family: 'lamp', tint: '#6fd8ff' },
  'neon-rose': { family: 'lamp', tint: '#ff6f9e' },
  water: { family: 'water', tint: '#4aa3b8' },
  'deck-timber': { family: 'timber', tint: '#8f6f50' },
  /* Inside finishes for lobbies, lift cars and stair cores. */
  terrazzo: { family: 'stone', tint: '#e2ddd3' },
  rubber: { family: 'plain', tint: '#26282b' },
  'fabric-slate': { family: 'plain', tint: '#56606b' },
  'fabric-sand': { family: 'plain', tint: '#b7a68c' },
} as const satisfies Readonly<Record<string, Finish>>;

export type FinishId = keyof typeof FINISHES;

/**
 * One bay of a facade: a strip of wall one storey tall.
 *
 * - `wall`: solid.
 * - `window`: a black-framed window from sill to lintel.
 * - `window-tall`: floor-to-ceiling glazing.
 * - `window-box`: a window with a deep projecting surround (image 2's
 *   signature frame on the upper storey).
 * - `door`: a front door, with a canopy if the bay asks for one.
 * - `garage`: a sectional garage door.
 * - `balcony`: a glazed door onto a projecting slab with a glass balustrade.
 * - `loggia`: a recessed balcony behind a glass balustrade flush with the wall.
 * - `shopfront`: ground-floor glazing over a stone stallriser, a door at one
 *   side and a fascia above it that is a sign slot for Lane 11.
 * - `curtain`: a curtain-wall module: storey-high glass between mullions,
 *   with a spandrel at the slab.
 * - `opening`: a car-park bay: an upstand and open air above it.
 * - `louvre`: metal louvres screening plant.
 */
export type BayModule =
  | 'wall'
  | 'window'
  | 'window-tall'
  | 'window-box'
  | 'door'
  | 'garage'
  | 'balcony'
  | 'loggia'
  | 'shopfront'
  | 'curtain'
  | 'opening'
  | 'louvre'
  | 'fins';

export interface BayDef {
  readonly module: BayModule;
  /** Across the face, metres. */
  readonly width: number;
  /**
   * For a door or a shopfront: the interior slot it leads into, so Lane 7's
   * interior lines up with it (`'home'`, `'lobby'`, `'shop-1'`).
   */
  readonly opens?: string;
  /** For a door: a canopy over it. */
  readonly canopy?: boolean;
  /** A doorway he walks through: the bay is left open for leaves that slide or swing. */
  readonly walkThrough?: boolean;
  /**
   * For fins: the battens' finish (timber by default, bronze for a louvre
   * screen). For a door: the leaf's finish, an accent (black by default).
   */
  readonly finish?: FinishId;
}

/** A row of bays across one face for one storey. */
export type BayRow = readonly BayDef[];

/**
 * A face of a volume. The bays are laid left to right as seen from outside
 * and centred on the face; whatever width they leave is solid wall at both
 * ends. `ground` replaces `typical` on the bottom storey and `top` on the
 * top one, so a tower of thirty storeys is three rows of data.
 */
export interface FaceDef {
  readonly typical: BayRow;
  readonly ground?: BayRow;
  readonly top?: BayRow;
  /** A different finish for this face (a timber feature wall). */
  readonly finish?: FinishId;
}

export type FaceSide = 'front' | 'back' | 'left' | 'right';

/** Things on a roof. Each is drawn and, where it is solid, collides. */
export type RooftopKind =
  | 'plant'
  | 'tank'
  | 'solar'
  | 'lift-overrun'
  | 'antenna'
  | 'skylight'
  | 'ac-unit'
  | 'cradle'
  | 'vent'
  | 'lamp-post'
  | 'pergola'
  | 'planter'
  | 'lounger'
  | 'pool';

export interface RooftopItem {
  readonly kind: RooftopKind;
  /** Building-local centre on the roof plane. */
  readonly x: number;
  readonly z: number;
  /** Footprint and height, metres. The kind's default when left out. */
  readonly width?: number;
  readonly depth?: number;
  readonly height?: number;
  /** How many in a row along x (solar rows, tank pairs). */
  readonly count?: number;
}

/**
 * Roof types. Flat by default, as image 2 is; `gable` is the pitched cousin
 * the Leafy Modern street mixes in (DECISIONS, 15 December 02:00): the same
 * cladding carried up into the gable, a thin dark metal roof over it.
 */
export type RoofType = 'parapet' | 'overhang' | 'terrace' | 'deck' | 'vault' | 'gable';

/**
 * A vaulted metal roof (the airport terminal): an arc across the volume's
 * width, running its whole depth, overhanging the sides by `eaves` and the
 * front by `canopy`, with a glazed band along the crown and glass filling
 * the gable under the arc.
 */
/**
 * A thick frame projecting forward from a volume's front face: a deep roof
 * slab with a timber soffit and downlights, cheeks down both sides, and
 * optionally a floor slab with a glass balustrade, so the storey behind it
 * reads as a lit box pushed out of the house.
 */
export interface FrameDef {
  /** How far it stands out from the glass, metres. */
  readonly projection: number;
  /** Depth of the roof band. */
  readonly band: number;
  readonly soffit: FinishId;
  /** A floor slab under the projection with a glass balustrade: a balcony the width of the house. */
  readonly floor: boolean;
}

export interface VaultDef {
  /** From the top of the walls to the crown, metres. */
  readonly rise: number;
  readonly eaves: number;
  readonly canopy: number;
  /** Share of the arc, about the crown, that is glazed. */
  readonly glazed: number;
}

export interface RoofDef {
  readonly type: RoofType;
  /** Height of the parapet above the roof slab. Image 2's is thin: 0.15 m. */
  readonly parapet: number;
  /** The coping along the parapet's top: image 2's thin dark line. */
  readonly coping: FinishId;
  /**
   * For an overhang roof: how far it reaches past the walls (0.6 m when left
   * out; a tropical pavilion's is 2 m and more), how thick its edge is, and
   * the finish of its underside. Past 1.2 m the soffit carries downlights.
   */
  readonly overhang?: number;
  readonly fascia?: number;
  readonly soffit?: FinishId;
  /** For a terrace: the sides that carry a glass balustrade. */
  readonly balustrade?: readonly FaceSide[];
  readonly items?: readonly RooftopItem[];
  /** For a vault roof. */
  readonly vault?: VaultDef;
  /**
   * For a gable roof: its pitch in degrees, which way the ridge runs (`x`
   * along the street, so the slopes face front and back), and the roofing.
   * `overhang` is the eaves' reach past the walls.
   */
  readonly pitch?: number;
  readonly ridge?: 'x' | 'z';
  readonly cover?: FinishId;
  /** A deep frame round the front face: the villa's signature. */
  readonly frame?: FrameDef;
}

export interface VolumeDef {
  readonly id: string;
  /** Footprint, building-local: the minimum corner and the size. */
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  /** Height of its lowest floor above the pavement. Above 0 it is cantilevered or stacked. */
  readonly base: number;
  /** Bottom to top. */
  readonly storeys: readonly StoreyUse[];
  readonly finish: FinishId;
  /** Faces not listed are solid wall. */
  readonly faces: Partial<Readonly<Record<FaceSide, FaceDef>>>;
  readonly roof: RoofDef;
  /** A band at the slab of each storey, if the facade expresses its floors. */
  readonly slabEdge?: FinishId;
}

/** A patch of the lot's ground. */
/**
 * `bed` is a planting bed: dark mulch, left clear for Lane 28's landscape
 * library to fill. The kit publishes every bed, tree pit, hedge line and
 * roof planter as a planting slot and draws only a stand-in.
 */
export type LotSurface = 'lawn' | 'driveway' | 'paving' | 'deck' | 'gravel' | 'pool' | 'bed';

export interface LotPatch {
  readonly surface: LotSurface;
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
}

export interface LotHedge {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  readonly height: number;
}

export interface LotWall extends LotHedge {
  readonly finish: FinishId;
  /**
   * Piers along the wall every this many metres, in `pierFinish`: the gated
   * estate's white piers between green-wall panels.
   */
  readonly piers?: number;
  readonly pierFinish?: FinishId;
  /** Raised off the ground: a barrier arm, a sign board. Nothing collides above head height. */
  readonly lift?: number;
}

export interface LotTree {
  readonly x: number;
  readonly z: number;
  /** To the top of the crown, metres. Young street trees are 4 to 6. */
  readonly height: number;
}

export interface LotDef {
  /** Along the street, metres. */
  readonly width: number;
  /** Back from the street edge, metres. */
  readonly depth: number;
  readonly patches: readonly LotPatch[];
  readonly hedges: readonly LotHedge[];
  readonly walls: readonly LotWall[];
  readonly trees: readonly LotTree[];
  /** Low bollard lights along the path and the drive. */
  readonly lights: readonly { readonly x: number; readonly z: number }[];
}

/** A car-park ramp between two decks. Building-local. */
export interface RampDef {
  readonly x: number;
  readonly z: number;
  /** Across the ramp. */
  readonly width: number;
  /** Along the ramp, in plan. */
  readonly length: number;
  /** The storey index it climbs from; it arrives one storey up. */
  readonly fromLevel: number;
  /** Which way it climbs, in plan. */
  readonly climbs: '+z' | '-z' | '+x' | '-x';
}

/** A run of marked parking bays on one deck. */
export interface BayRunDef {
  readonly level: number;
  /** The run's first bay corner, building-local. */
  readonly x: number;
  readonly z: number;
  readonly count: number;
  /** Bays run along x; cars nose in towards +z or -z. */
  readonly nose: '+z' | '-z';
}

/** Marked parking: bay size, from common practice. */
export const PARKING_BAY = { width: 2.5, depth: 5.0, line: 0.1, wheelStop: 0.8 } as const;

/** Columns in an open deck. */
export interface ColumnGridDef {
  readonly x: number;
  readonly z: number;
  readonly countX: number;
  readonly countZ: number;
  readonly spacingX: number;
  readonly spacingZ: number;
  readonly size: number;
}

/**
 * A round tower with a glazed cab: the airport's control tower. A shaft on
 * a podium, a flared underside, a cab of outward-leaning glass, a roof disc
 * and masts on it.
 */
export interface MastDef {
  readonly x: number;
  readonly z: number;
  /** Top of the shaft, where the cab's underside begins. */
  readonly height: number;
  readonly shaftRadius: number;
  readonly cabRadius: number;
  readonly cabHeight: number;
  readonly finish: FinishId;
  /** A ring of a building round the foot, radius and height. */
  readonly podium?: { readonly radius: number; readonly height: number };
}

export type BuildingKind =
  'duplex' | 'family' | 'villa' | 'block' | 'tower' | 'car-park' | 'civic' | 'site';

export interface BuildingDesign {
  readonly id: string;
  readonly kind: BuildingKind;
  /** Short and plain, for the harness and the hand-back. */
  readonly label: string;
  readonly volumes: readonly VolumeDef[];
  readonly lot: LotDef;
  /** Round masts: an airport control tower. */
  readonly masts?: readonly MastDef[];
  /** Car parks only. */
  readonly ramps?: readonly RampDef[];
  readonly bayRuns?: readonly BayRunDef[];
  readonly columns?: readonly ColumnGridDef[];
  /** Lifts, stairs, escalators and the lobby: how people move between floors. */
  readonly vertical?: VerticalDef;
}

/**
 * How far each level of detail is drawn. Render budget, kept with the
 * kit's other tuning so a device tier is one table to change.
 *
 * Tall buildings are seen from much further away than houses: the cull
 * distance grows with height, so a tower stays on the skyline from the
 * other side of the city while a duplex two streets away is not drawn.
 */
export const BUILDING_LOD = {
  /** Metres to the nearest point of the lot. Nearer than this: every module. */
  near: 70,
  /** Out to here: the volumes, the glass and the rooms, without frames or rooftop detail. */
  mid: 190,
  /** A house past this is not drawn. */
  cullLow: 320,
  /** A building this tall or taller is never culled inside the city. */
  skylineHeight: 40,
  cullSkyline: 2400,
  /** How far past a boundary a building keeps its tier, so standing on one costs nothing. */
  hysteresis: 10,
} as const;

/**
 * The skyline band of tower stand-ins past the streamed districts
 * (DECISIONS R-30). Lane 2 sets where the band sits; these are the shapes in
 * it. Heights in metres.
 */
export const SKYLINE_BAND = {
  inner: 260,
  outer: 1500,
  count: 140,
  /** Mid-rise slabs fill the band. */
  slabMin: 18,
  /** Towers break the line. */
  towerMin: 55,
  /** The few tall ones, never in the middle of a view. */
  tallMin: 120,
  tallMax: 210,
  /** Share of stand-ins that are towers, and of those, tall ones. */
  towerShare: 0.2,
  tallShare: 0.08,
} as const;

/** Tiers of detail, nearest first. */
export type KitTier = 'near' | 'mid' | 'far';

/** The height of a stack of storeys, metres. */
export function storeysHeight(storeys: readonly StoreyUse[]): number {
  return storeys.reduce((sum, use) => sum + STOREY_HEIGHT[use], 0);
}

/** The height of a volume's roof slab above the pavement. */
export function volumeTop(volume: VolumeDef): number {
  return volume.base + storeysHeight(volume.storeys);
}

/** The highest roof of a design, without parapet or rooftop items. */
export function designHeight(design: BuildingDesign): number {
  const roofs = design.volumes.reduce(
    (top, volume) => Math.max(top, volumeTop(volume) + (volume.roof.vault?.rise ?? 0)),
    0,
  );
  return (design.masts ?? []).reduce(
    (top, mast) => Math.max(top, mast.height + mast.cabHeight + 2),
    roofs,
  );
}

/** `count` copies of a bay. */
export function bays(count: number, bay: BayDef): BayRow {
  return Array.from({ length: count }, () => bay);
}
