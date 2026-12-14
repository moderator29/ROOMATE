/**
 * A part: one box, drum, cone or leaf mass, in metres, on a named surface.
 *
 * Every module in the yard is a pure function from data to a list of parts.
 * That keeps the build testable without a renderer (a pool can be asked
 * whether it has coping; a facade whether every planter slot is filled), and
 * lets the view merge a whole street into a handful of draw calls.
 */

import type { RecsSurfaceId } from '@roomate/content';

export type PartShape = 'box' | 'drum' | 'cone' | 'mass';

export interface Part {
  readonly shape: PartShape;
  /** Centre, metres. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Size along x, y and z before rotation. A drum's w and d are its diameters. */
  readonly w: number;
  readonly h: number;
  readonly d: number;
  readonly surface: RecsSurfaceId;
  /** Radians about Y, then tilt about X and Z. */
  readonly rotY?: number;
  readonly tiltX?: number;
  readonly tiltZ?: number;
  /** Replaces the surface's own colour. From content data only. */
  readonly tint?: string;
  /** What the part is, for tests and for the view to pick parts out. */
  readonly tag?: string;
}

type Extra = Partial<Pick<Part, 'rotY' | 'tiltX' | 'tiltZ' | 'tint' | 'tag'>>;

export function box(
  surface: RecsSurfaceId,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  extra: Extra = {},
): Part {
  return { shape: 'box', surface, x, y, z, w, h, d, ...extra };
}

/** A box given by its base centre: what most things that stand on a floor want. */
export function standing(
  surface: RecsSurfaceId,
  x: number,
  base: number,
  z: number,
  w: number,
  h: number,
  d: number,
  extra: Extra = {},
): Part {
  return box(surface, x, base + h / 2, z, w, h, d, extra);
}

export function drum(
  surface: RecsSurfaceId,
  x: number,
  base: number,
  z: number,
  diameter: number,
  h: number,
  extra: Extra = {},
): Part {
  return { shape: 'drum', surface, x, y: base + h / 2, z, w: diameter, h, d: diameter, ...extra };
}

export function cone(
  surface: RecsSurfaceId,
  x: number,
  base: number,
  z: number,
  diameter: number,
  h: number,
  extra: Extra = {},
): Part {
  return { shape: 'cone', surface, x, y: base + h / 2, z, w: diameter, h, d: diameter, ...extra };
}

/** A rounded mass of leaves. */
export function mass(
  surface: RecsSurfaceId,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  extra: Extra = {},
): Part {
  return { shape: 'mass', surface, x, y, z, w, h, d, ...extra };
}

/** Moves and turns a list of parts as one thing: turn about the origin, then move. */
export function place(
  parts: readonly Part[],
  dx: number,
  dy: number,
  dz: number,
  rotY = 0,
): Part[] {
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  return parts.map((part) => ({
    ...part,
    x: dx + part.x * cos + part.z * sin,
    y: dy + part.y,
    z: dz - part.x * sin + part.z * cos,
    rotY: (part.rotY ?? 0) + rotY,
  }));
}

/** A steady pseudo-random number in 0..1 from two coordinates. Same street, same trees. */
export function steady(a: number, b: number): number {
  let h =
    (Math.imul(Math.round(a * 977), 374761393) + Math.imul(Math.round(b * 983), 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

/** A flat pool of light on the ground under a lamp. */
export function lightCard(
  surface: 'cardWarm' | 'cardCool' | 'cardPool',
  x: number,
  y: number,
  z: number,
  diameter: number,
): Part {
  return { shape: 'drum', surface, x, y, z, w: diameter, h: 0.01, d: diameter, tag: 'light-card' };
}
