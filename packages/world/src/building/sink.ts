/**
 * Where an assembling building puts its parts.
 *
 * Everything is written in building-local metres (see
 * `packages/content/src/building/kit.ts` for the axes) and turned into world
 * metres once, at the end, by `toWorld`. A facade is written in a face's own
 * frame: `a` runs left to right along the face as seen from outside, `b`
 * runs out of the face, so the same window code serves all four sides.
 */

import { FINISHES, type FinishId, type KitFamily } from '@roomate/content';
import type {
  BuildingPlacement,
  KitBlobPart,
  KitBoxPart,
  KitCylinderPart,
  KitParts,
  KitPrismPart,
  KitQuadPart,
  RoomView,
} from './types.js';

/** A face of a volume: its middle on the outer plane, which way it looks, how wide it is. */
export interface Face {
  readonly ox: number;
  readonly oz: number;
  /** Radians about Y. 0 looks down +z. */
  readonly theta: number;
  readonly width: number;
}

/** Lengths below this are not drawn. Keeps slivers out of the merge. */
const EPSILON = 0.005;

function finishOf(finish: FinishId): { family: KitFamily; tint: string } {
  return FINISHES[finish];
}

export class PartSink {
  readonly boxes: KitBoxPart[] = [];
  readonly cylinders: KitCylinderPart[] = [];
  readonly blobs: KitBlobPart[] = [];
  readonly quads: KitQuadPart[] = [];
  readonly prisms: KitPrismPart[] = [];

  /** A box by centre and size, building-local. */
  box(
    finish: FinishId,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy: number,
    sz: number,
    rotationY = 0,
    tiltX = 0,
  ): void {
    if (sx < EPSILON || sy < EPSILON || sz < EPSILON) return;
    this.boxes.push({ ...finishOf(finish), x, y, z, sx, sy, sz, rotationY, tiltX });
  }

  /** A box between two corners, building-local, unturned. */
  span(
    finish: FinishId,
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
  ): void {
    this.box(finish, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0);
  }

  /** A box written as the far tier's whole volume, with its window grid. */
  farBox(
    tint: string,
    x0: number,
    x1: number,
    y0: number,
    y1: number,
    z0: number,
    z1: number,
    grid: NonNullable<KitBoxPart['grid']>,
  ): void {
    this.boxes.push({
      family: 'far',
      tint,
      x: (x0 + x1) / 2,
      y: (y0 + y1) / 2,
      z: (z0 + z1) / 2,
      sx: x1 - x0,
      sy: y1 - y0,
      sz: z1 - z0,
      rotationY: 0,
      tiltX: 0,
      grid,
    });
  }

  cylinder(
    finish: FinishId,
    x: number,
    y: number,
    z: number,
    radius: number,
    height: number,
    shape: { readonly segments?: number; readonly under?: boolean } = {},
  ): void {
    if (radius < EPSILON || height < EPSILON) return;
    this.cylinders.push({ ...finishOf(finish), x, y, z, radius, height, ...shape });
  }

  blob(
    finish: FinishId,
    x: number,
    y: number,
    z: number,
    rx: number,
    ry: number,
    rz: number,
  ): void {
    this.blobs.push({ ...finishOf(finish), x, y, z, rx, ry, rz });
  }

  /** A gable end: a triangle `width` across and `height` tall, run `depth` along its own Z. */
  prism(
    finish: FinishId,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    rotationY: number,
  ): void {
    if (width < EPSILON || height < EPSILON || depth < EPSILON) return;
    this.prisms.push({ ...finishOf(finish), x, y, z, width, height, depth, rotationY });
  }

  quad(
    finish: FinishId,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    rotationY: number,
    tiltX = 0,
    room?: RoomView,
  ): void {
    if (width < EPSILON || height < EPSILON) return;
    const base = { ...finishOf(finish), x, y, z, width, height, rotationY, tiltX };
    this.quads.push(room === undefined ? base : { ...base, room });
  }

  /** The point `a` along and `b` out of a face. */
  static at(face: Face, a: number, b: number): { x: number; z: number } {
    const cos = Math.cos(face.theta);
    const sin = Math.sin(face.theta);
    return { x: face.ox + a * cos + b * sin, z: face.oz - a * sin + b * cos };
  }

  /** A box in a face's frame, from `a0` to `a1` along it and `b0` to `b1` out of it. */
  faceBox(
    face: Face,
    finish: FinishId,
    a0: number,
    a1: number,
    y0: number,
    y1: number,
    b0: number,
    b1: number,
  ): void {
    const centre = PartSink.at(face, (a0 + a1) / 2, (b0 + b1) / 2);
    this.box(finish, centre.x, (y0 + y1) / 2, centre.z, a1 - a0, y1 - y0, b1 - b0, face.theta);
  }

  /** A flat pane in a face's frame, `b` out of the face, facing out. */
  faceQuad(
    face: Face,
    finish: FinishId,
    a0: number,
    a1: number,
    y0: number,
    y1: number,
    b: number,
    room?: RoomView,
  ): void {
    const centre = PartSink.at(face, (a0 + a1) / 2, b);
    this.quad(finish, centre.x, (y0 + y1) / 2, centre.z, a1 - a0, y1 - y0, face.theta, 0, room);
  }

  /** The room seen through an opening: drawn by the `interior` family, just behind the glass. */
  faceRoom(
    face: Face,
    a0: number,
    a1: number,
    y0: number,
    y1: number,
    b: number,
    room: RoomView,
  ): void {
    if (a1 - a0 < EPSILON || y1 - y0 < EPSILON) return;
    const centre = PartSink.at(face, (a0 + a1) / 2, b);
    this.quads.push({
      family: 'interior',
      tint: '#ffffff',
      x: centre.x,
      y: (y0 + y1) / 2,
      z: centre.z,
      width: a1 - a0,
      height: y1 - y0,
      rotationY: face.theta,
      tiltX: 0,
      room,
    });
  }

  /** A post in a face's frame. */
  faceCylinder(
    face: Face,
    finish: FinishId,
    a: number,
    b: number,
    y0: number,
    y1: number,
    radius: number,
  ): void {
    const centre = PartSink.at(face, a, b);
    this.cylinder(finish, centre.x, (y0 + y1) / 2, centre.z, radius, y1 - y0);
  }

  /** Everything written so far, moved from the lot onto the street. */
  toWorld(placement: BuildingPlacement): KitParts {
    const angle = (placement.facing * Math.PI) / 2;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const move = (x: number, z: number): { x: number; z: number } => ({
      x: placement.x + x * cos + z * sin,
      z: placement.z - x * sin + z * cos,
    });
    return {
      boxes: this.boxes.map((part) => {
        const at = move(part.x, part.z);
        if (part.grid === undefined || placement.facing % 2 === 0) {
          return { ...part, ...at, rotationY: part.rotationY + angle };
        }
        /* A far box stays axis-aligned so its grid shader can read its
           faces from the world normal: a quarter turn swaps its sides. */
        return { ...part, ...at, sx: part.sz, sz: part.sx };
      }),
      cylinders: this.cylinders.map((part) => ({ ...part, ...move(part.x, part.z) })),
      blobs: this.blobs.map((part) => {
        const at = move(part.x, part.z);
        return placement.facing % 2 === 0
          ? { ...part, ...at }
          : { ...part, ...at, rx: part.rz, rz: part.rx };
      }),
      quads: this.quads.map((part) => ({
        ...part,
        ...move(part.x, part.z),
        rotationY: part.rotationY + angle,
      })),
      prisms: this.prisms.map((part) => ({
        ...part,
        ...move(part.x, part.z),
        rotationY: part.rotationY + angle,
      })),
    };
  }
}
