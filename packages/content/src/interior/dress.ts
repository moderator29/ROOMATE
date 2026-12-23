/**
 * How a public room is dressed overhead and along its walls: one light set
 * of parts, put together differently by each place. The client draws a
 * room's whole dress in three draw calls (`world/rooms/dress.ts`), so a
 * place gets its own ceiling from data alone.
 *
 * Metres on the room's own plan, heights off its floor.
 */

/** Beams across the room, one every so often, hung under the ceiling. */
export interface BeamsDef {
  /** The way each one runs. */
  readonly along: 'x' | 'z';
  readonly every: number;
  readonly wide: number;
  readonly deep: number;
  readonly colour: string;
  /** An open truss: a bar over and a bar under with struts between, for a hall. */
  readonly truss?: boolean;
}

/** A round duct, or a rail for hanging things from, the whole length of the room. */
export interface PipeDef {
  readonly along: 'x' | 'z';
  /** Where it runs, across its own way. */
  readonly at: number;
  readonly y: number;
  readonly radius: number;
  readonly colour: string;
}

export type LampShape = 'dome' | 'globe' | 'cone' | 'tube';

/** Lamps of one kind, each on its own cord, and the light each lays on the floor. */
export interface LampsDef {
  readonly shape: LampShape;
  /** The underside of the shade. */
  readonly y: number;
  readonly radius: number;
  readonly shade: string;
  readonly light: string;
  readonly at: readonly (readonly [x: number, z: number])[];
}

/** Cloth hung flat from the ceiling: a banner, or a run of bunting's worth. */
export interface BannerDef {
  readonly x: number;
  readonly z: number;
  readonly top: number;
  readonly width: number;
  readonly drop: number;
  /** Degrees: the way one face looks. */
  readonly facing: number;
  readonly colour: string;
  readonly stripe: string;
}

/** A trough of trailing plants on two cords. */
export interface HangingPlantDef {
  readonly x: number;
  readonly z: number;
  readonly y: number;
  readonly long: number;
  readonly along: 'x' | 'z';
}

/** A window in the ceiling, with the day in it. */
export interface SkylightDef {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
}

/** A mat or an inlay on the floor: a border, a field, and stripes across it. */
export interface MatDef {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  readonly edge: string;
  readonly field: string;
  readonly stripe?: string;
}

export interface RoomDressDef {
  readonly ceiling: number;
  readonly beams?: BeamsDef;
  readonly pipes?: readonly PipeDef[];
  readonly lamps?: readonly LampsDef[];
  readonly banners?: readonly BannerDef[];
  readonly plants?: readonly HangingPlantDef[];
  readonly skylights?: readonly SkylightDef[];
  readonly mats?: readonly MatDef[];
}

/** A grid of spots, for lamps in rows. */
export function rows(
  xs: readonly number[],
  zs: readonly number[],
): readonly (readonly [number, number])[] {
  return xs.flatMap((x) => zs.map((z) => [x, z] as const));
}
