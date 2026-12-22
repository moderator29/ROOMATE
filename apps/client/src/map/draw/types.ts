/**
 * The map's drawing data: plain shapes in city metres, and nothing about how
 * they are painted.
 *
 * City metres have Market Row's middle at the origin, +x east, +z south
 * (`city/riverside-layout.ts`), and heights in metres above the street. The
 * whole-city map, the corner mini map and the driving map all paint from
 * these shapes (`docs/team/t23/map-contract.md`), so a street cannot be in
 * one place on one of them and somewhere else on another.
 */

import type { CityPoint } from '@roomate/sim';

export type { CityPoint };

/**
 * How honest a shape is.
 *
 * - `open`: a player can stand there today, and it is drawn from the data the
 *   3D street is built from.
 * - `planned`: laid out in the city plan and not built. Drawn as a pale model,
 *   named "not open yet", never offered.
 * - `scenery`: hills, fields and woods outside every district. It has no
 *   name, no pin and nothing to press.
 */
export type DrawState = 'open' | 'planned' | 'scenery';

export type AreaKind =
  | 'water'
  | 'park'
  | 'beach'
  | 'square'
  | 'wharf'
  | 'wood'
  | 'field'
  | 'crop'
  | 'hill'
  | 'plot'
  | 'yard'
  | 'runway'
  | 'apron'
  | 'path';

/** A flat shape on the ground. The ring is closed by itself. */
export interface DrawnArea {
  readonly id: string;
  readonly kind: AreaKind;
  readonly ring: readonly CityPoint[];
  readonly state: DrawState;
  readonly district: string | null;
}

export type RoadRank = 'avenue' | 'main' | 'street' | 'lane' | 'path';

export interface DrawnRoad {
  readonly id: string;
  /** Written along it from the street level on; null when the data has none. */
  readonly name: string | null;
  readonly rank: RoadRank;
  readonly points: readonly CityPoint[];
  /** Kerb to kerb, metres. */
  readonly width: number;
  /** One pavement, metres. */
  readonly pavement: number;
  readonly state: DrawState;
  readonly district: string | null;
  /**
   * True where the 3D world has this road under a car today. The avenues
   * between districts are the bus routes' own lines: real on the plan, not
   * yet laid in 3D, so a driving map must not route along them.
   */
  readonly drivable: boolean;
}

export interface RailPoint extends CityPoint {
  readonly y: number;
}

export interface DrawnRail {
  readonly id: string;
  readonly name: string;
  readonly mode: 'metro' | 'glide' | 'intercity';
  readonly colour: string;
  readonly points: readonly RailPoint[];
}

export interface DrawnStation {
  readonly id: string;
  readonly name: string;
  readonly at: CityPoint;
  readonly lines: readonly string[];
  readonly state: DrawState;
}

export type SolidShape = 'box' | 'gable' | 'barrel' | 'drum' | 'dome';

/** What its walls show once the map is close enough to see walls. */
export type SolidFace = 'brick' | 'glass' | 'stone' | 'shed' | 'house' | 'plain';

/** The importance that decides how far out a building is still drawn. */
export type SolidRank = 'landmark' | 'major' | 'fill' | 'detail';

/** A building, or one part of one: a footprint raised to a height. */
export interface DrawnSolid {
  readonly id: string;
  /** The parts of one landmark share a group and are drawn together. */
  readonly group: string | null;
  /** The place it is, when it is one a player can look up. */
  readonly place: string | null;
  readonly district: string | null;
  readonly x: number;
  readonly z: number;
  /** Along the front, and front to back. */
  readonly width: number;
  readonly depth: number;
  /** Radians the front looks along: 0 is +z (south), as the kit's plots are. */
  readonly out: number;
  readonly base: number;
  readonly height: number;
  readonly floors: number;
  readonly shape: SolidShape;
  readonly face: SolidFace;
  readonly wall: string;
  readonly roof: string;
  /** Set for a building with a shop at the pavement: its board and its canvas. */
  readonly shop: { readonly board: string; readonly awning: string | null } | null;
  /** Somebody is up in it all night: a hospital, a hotel. */
  readonly allNight?: boolean;
  readonly state: DrawState;
  readonly rank: SolidRank;
}

/** A building worth finding from across the city. */
export interface DrawnLandmark {
  /** The solids' `group`. */
  readonly id: string;
  readonly place: string | null;
  readonly name: string;
  readonly at: CityPoint;
  /** The top of it, metres. */
  readonly top: number;
  /** Its widest side, metres, which decides how much it grows when far away. */
  readonly span: number;
  readonly state: DrawState;
}

export interface DrawnTree {
  readonly x: number;
  readonly z: number;
  /** Crown radius, metres. */
  readonly r: number;
  readonly kind: 'round' | 'tall';
  /** 0 to 1, for a crown a little lighter or darker than its neighbour. */
  readonly tone: number;
  readonly state: DrawState;
}

/** Something small on open ground: seen from the street level in, and nothing to press. */
export interface DrawnSmall {
  readonly kind: 'fence' | 'bins' | 'prints' | 'snowman';
  readonly x: number;
  readonly z: number;
  /** Radians the long way of it runs, from +x towards +z. */
  readonly turn: number;
  /** Metres from end to end, for what has a length. */
  readonly long: number;
  /** 0 to 1: this one's own look. */
  readonly tone: number;
}

export interface DrawnDistrict {
  /** The last part of its address, and its whole address. */
  readonly id: string;
  readonly place: string;
  readonly name: string;
  readonly line: string;
  readonly accent: string;
  readonly centre: CityPoint;
  readonly size: { readonly width: number; readonly depth: number };
  readonly ring: readonly CityPoint[];
  readonly state: DrawState;
  /** `kit`: drawn from a district kit's plots and roads. `layout`: from the plan alone. */
  readonly source: 'kit' | 'layout';
}

/** The whole city, ready to paint. */
export interface CityDrawing {
  readonly districts: readonly DrawnDistrict[];
  readonly areas: readonly DrawnArea[];
  readonly roads: readonly DrawnRoad[];
  readonly rails: readonly DrawnRail[];
  readonly stations: readonly DrawnStation[];
  readonly solids: readonly DrawnSolid[];
  readonly landmarks: readonly DrawnLandmark[];
  readonly trees: readonly DrawnTree[];
  readonly smalls: readonly DrawnSmall[];
}
