/**
 * The apartment is data. The client builds meshes from it and the simulation
 * builds its grid from it, so object ids, footprints and interaction points
 * stay the same when art is swapped in.
 *
 * Units are metres, Y up, as in BUILD_SPEC "Apartment world spec".
 */

export type RoomId =
  'hall' | 'living' | 'kitchen' | 'corridor' | 'bedroom-a' | 'bedroom-b' | 'bathroom';

export interface Rect {
  readonly x: readonly [number, number];
  readonly z: readonly [number, number];
}

export interface RoomDef extends Rect {
  readonly id: RoomId;
  readonly name: string;
}

export type WallKind = 'exterior' | 'low';

export interface WallDef {
  readonly id: string;
  /** Start and end in metres, on the floor plane. */
  readonly from: readonly [number, number];
  readonly to: readonly [number, number];
  /** Exterior walls are 2.6 m; low walls are drawn 1.1 m so the camera sees in. */
  readonly kind: WallKind;
  readonly thickness: number;
  /** Openings along the wall, as distances from `from`, for doors and arches. */
  readonly openings?: readonly { readonly at: number; readonly width: number }[];
}

export type Verb = 'open' | 'close' | 'use';

export interface InteractionPoint {
  /** Where the raccoon stands to use the object. */
  readonly x: number;
  readonly z: number;
  /** Degrees the raccoon faces, 0 is +Z. */
  readonly facing: number;
}

export type ObjectKind =
  | 'fridge'
  | 'cooker'
  | 'sink'
  | 'counter'
  | 'cupboard'
  | 'table'
  | 'chair'
  | 'sofa'
  | 'tv'
  | 'tv-stand'
  | 'coffee-table'
  | 'rug'
  | 'plant'
  | 'lamp'
  | 'picture'
  | 'sideboard'
  | 'window'
  | 'door';

export interface ObjectDef {
  readonly id: string;
  readonly kind: ObjectKind;
  readonly room: RoomId;
  /** Centre of the footprint, in metres. */
  readonly x: number;
  readonly z: number;
  /** Footprint size in metres, before rotation. */
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  /** Rotation about Y, in degrees. */
  readonly rotation: number;
  /** Whether a raccoon is stopped by it. */
  readonly solid: boolean;
  readonly verbs?: readonly Verb[];
  readonly interactAt?: InteractionPoint;
}

export interface ApartmentDef {
  readonly id: string;
  readonly name: string;
  /** Floor plan size in metres. */
  readonly width: number;
  readonly depth: number;
  /** Navigation grid cell size in metres. */
  readonly cellSize: number;
  readonly rooms: readonly RoomDef[];
  readonly walls: readonly WallDef[];
  readonly objects: readonly ObjectDef[];
  /** Where a raccoon appears when it joins. */
  readonly spawnPoints: readonly { readonly x: number; readonly z: number }[];
}
