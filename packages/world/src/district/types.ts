/**
 * A district, described rather than modelled.
 *
 * Everything in this file is plain data. A few kilobytes of it become a
 * street of a hundred buildings, identically on every device, because the
 * generator that reads it is seeded and pure. No three.js, no React, no I/O.
 */

/** The silhouette family a building belongs to. Not a model: a shape rule. */
export type BuildingArchetype = 'shophouse' | 'tenement' | 'tower' | 'kiosk' | 'hall' | 'yard';

export type DistrictKind =
  | 'residential'
  | 'commercial'
  | 'market'
  | 'entertainment'
  | 'business'
  | 'transport'
  | 'recreation';

/** Street furniture and parked things. Same instancing path as the buildings. */
export type DressingKind = 'tree' | 'lamp' | 'bench' | 'bin' | 'car' | 'planter' | 'stall';

export interface DistrictGrid {
  readonly blocksX: number;
  readonly blocksZ: number;
  /** Metres. */
  readonly blockWidth: number;
  readonly blockDepth: number;
  /** Carriageway width, metres. Pavements sit outside it. */
  readonly streetWidth: number;
  readonly pavement: number;
}

export interface LotRule {
  readonly minWidth: number;
  readonly maxWidth: number;
  /** How far back from the pavement a building runs. */
  readonly depth: number;
}

export interface DistrictPalette {
  readonly ground: string;
  readonly road: string;
  readonly pavement: string;
  readonly facades: readonly string[];
  readonly roofs: readonly string[];
  readonly trim: string;
  readonly glass: string;
  readonly awnings: readonly string[];
  readonly foliage: readonly string[];
  /** Paint on the road: centre dashes, crossings, the gutter line. */
  readonly paint: string;
  /**
   * What lights up after dark: a window with somebody in, a shop sign, a
   * lamp head. The generator spreads these over the frontages, so a street
   * at night is a run of different warms rather than one colour repeated.
   */
  readonly nightGlow: readonly string[];
}

/**
 * Something that must exist whatever the dice say: the player's own
 * building, the market hall. It claims the lot nearest its anchor.
 */
export interface LandmarkDef {
  readonly id: string;
  readonly name: string;
  readonly archetype: BuildingArchetype;
  /** Where it wants to be, in district metres. */
  readonly anchor: { readonly x: number; readonly z: number };
  readonly floors: number;
  readonly facade: string;
  readonly roof: string;
  /** The id of the place in the world graph this building is. */
  readonly place?: string;
  /** What a player does inside, if anything. */
  readonly venue?: { readonly kind: string; readonly ref: string };
  /** Widen the lot to at least this, for a hall or a market. */
  readonly minWidth?: number;
}

/** How much street furniture, per 100 m of pavement. */
export interface DressingDensity {
  readonly trees: number;
  readonly lamps: number;
  readonly benches: number;
  readonly bins: number;
  readonly cars: number;
  readonly planters: number;
}

export interface DistrictDef {
  /** The district's place id, as a plain string: data declares it. */
  readonly id: string;
  readonly name: string;
  readonly kind: DistrictKind;
  /** The whole district regenerates identically from this string. */
  readonly seed: string;
  readonly grid: DistrictGrid;
  readonly lots: LotRule;
  readonly mix: readonly { readonly archetype: BuildingArchetype; readonly weight: number }[];
  readonly palette: DistrictPalette;
  readonly landmarks: readonly LandmarkDef[];
  readonly dressing: DressingDensity;
  /** Ambient raccoons walking the pavements. Not networked. */
  readonly pedestrians: number;
}

export interface Rect {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
}

/** Which way a lot faces: the compass of a grid, in radians about Y. */
export type Facing = 0 | 1 | 2 | 3;

export interface StreetSegment {
  readonly id: string;
  readonly axis: 'x' | 'z';
  /** Centre line and extent, in metres. */
  readonly from: { readonly x: number; readonly z: number };
  readonly to: { readonly x: number; readonly z: number };
  readonly width: number;
}

export interface LotRecord extends Rect {
  readonly id: string;
  readonly blockId: string;
  readonly facing: Facing;
}

export interface BuildingRecord {
  readonly id: string;
  readonly lotId: string;
  readonly archetype: BuildingArchetype;
  /** Centre of the footprint, district metres. */
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  readonly facing: Facing;
  readonly floors: number;
  readonly floorHeight: number;
  readonly facade: string;
  readonly roof: string;
  readonly trim: string;
  readonly awning: string | null;
  readonly sign: string | null;
  readonly balconies: boolean;
  readonly windowCols: number;
  /** Where a raccoon stands to go in, and which way they face. */
  readonly entrance: { readonly x: number; readonly z: number; readonly facing: Facing };
  readonly landmarkId: string | null;
  readonly name: string | null;
  readonly place: string | null;
  readonly venue: { readonly kind: string; readonly ref: string } | null;
}

export interface DressingRecord {
  readonly id: string;
  readonly kind: DressingKind;
  readonly x: number;
  readonly z: number;
  readonly rotationY: number;
  readonly scale: number;
  readonly colour: string;
}

export interface Bounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

export interface DistrictLayout {
  readonly def: DistrictDef;
  /** Total extent, centred on the origin. */
  readonly bounds: Bounds;
  readonly streets: readonly StreetSegment[];
  readonly blocks: readonly (Rect & { readonly id: string })[];
  readonly lots: readonly LotRecord[];
  readonly buildings: readonly BuildingRecord[];
  readonly dressing: readonly DressingRecord[];
  /** The same shape `packages/sim` already walks about in. */
  readonly obstacles: { readonly boxes: readonly Bounds[]; readonly arena: Bounds };
  /** Points along the pavements, for ambient raccoons to walk between. */
  readonly pedestrianPath: readonly { readonly x: number; readonly z: number }[];
}
