/**
 * What the boathouse and its cafe are joined from: round rails, boarded
 * walls with real openings, glazed frames and long slabs. All in the
 * boathouse's own frame (`boathouse.ts`).
 */

import {
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Path,
  Shape,
  TorusGeometry,
  Vector3,
} from 'three';
import { GREEN_COLOURS } from '@roomate/content';
import type { Kit } from './build.ts';

const TRIM = new Color(GREEN_COLOURS.trim);
const FRAME = new Color(GREEN_COLOURS.frame);

export type At = readonly [number, number, number];

/** A round post or rail between two points. */
export function rod(
  b: Kit['plain'],
  from: At,
  to: At,
  radius: number,
  colour: Color,
  sides = 8,
): void {
  const a = new Vector3(...from);
  const z = new Vector3(...to);
  const dir = z.clone().sub(a);
  const g = new CylinderGeometry(radius, radius, dir.length(), sides, 1);
  g.rotateX(Math.PI / 2);
  g.lookAt(dir);
  g.translate((a.x + z.x) / 2, (a.y + z.y) / 2, (a.z + z.z) / 2);
  b.add(g, colour);
}

export interface Hole {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
  /** An arched head rather than a square one. */
  readonly arch?: boolean;
}

export function holePath(h: Hole): Path {
  const p = new Path();
  p.moveTo(h.x - h.w / 2, h.y);
  p.lineTo(h.x + h.w / 2, h.y);
  p.lineTo(h.x + h.w / 2, h.y + h.h);
  if (h.arch === true) p.absarc(h.x, h.y + h.h, h.w / 2, 0, Math.PI, false);
  p.lineTo(h.x - h.w / 2, h.y + h.h);
  p.lineTo(h.x - h.w / 2, h.y);
  return p;
}

/** How thick the boathouse's walls are, metres. */
export const THICK = 0.18;

/** A boarded wall with real openings, standing on the floor and facing +z before it is turned. */
export function wall(
  kit: Kit,
  outline: readonly (readonly [number, number])[],
  holes: readonly Hole[],
  at: At,
  turn: number,
): void {
  const shape = new Shape();
  outline.forEach(([x, y], i) => {
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  shape.holes = holes.map(holePath);
  const g = new ExtrudeGeometry(shape, { depth: THICK, bevelEnabled: false, curveSegments: 10 });
  g.translate(0, 0, -THICK);
  g.rotateY(turn);
  g.translate(...at);
  kit.boards.add(g);
}

/** The frame, bars, sill and glass that fill a hole in a wall. */
export function glaze(
  kit: Kit,
  h: Hole,
  across: number,
  up: number,
  at: At,
  turn: number,
  sill = true,
): void {
  const sin = Math.sin(turn);
  const cos = Math.cos(turn);
  const put = (b: Kit['plain'], x: number, y: number, z: number, size: At, colour: Color): void => {
    b.box([at[0] + x * cos + z * sin, at[1] + y, at[2] - x * sin + z * cos], size, colour, turn);
  };
  const t = 0.09;
  for (const side of [-1, 1] as const) {
    put(kit.plain, h.x + side * (h.w / 2 - t / 2), h.y + h.h / 2, 0.02, [t, h.h, 0.12], TRIM);
  }
  put(kit.plain, h.x, h.y + h.h - t / 2, 0.02, [h.w, t, 0.12], TRIM);
  put(kit.plain, h.x, h.y + t / 2, 0.02, [h.w, t, 0.12], TRIM);
  for (let i = 1; i < across; i++) {
    put(
      kit.plain,
      h.x - h.w / 2 + (h.w * i) / across,
      h.y + h.h / 2,
      -0.05,
      [0.045, h.h, 0.05],
      FRAME,
    );
  }
  for (let i = 1; i < up; i++) {
    put(kit.plain, h.x, h.y + (h.h * i) / up, -0.05, [h.w, 0.045, 0.05], FRAME);
  }
  if (sill) put(kit.plain, h.x, h.y - 0.05, 0.08, [h.w + 0.24, 0.08, 0.26], FRAME);
  kit.glass.quad(
    [at[0] + h.x * cos - 0.06 * sin, at[1] + h.y + h.h / 2, at[2] - h.x * sin - 0.06 * cos],
    h.w,
    h.h,
    turn,
  );
  if (h.arch === true) {
    const rim = new TorusGeometry(h.w / 2 - 0.02, 0.06, 6, 20, Math.PI);
    rim.translate(h.x, h.y + h.h, 0.02);
    rim.rotateY(turn);
    rim.translate(...at);
    kit.plain.add(rim, TRIM);
    const pane = new CylinderGeometry(h.w / 2, h.w / 2, 0.01, 20, 1, false, -Math.PI / 2, Math.PI);
    pane.rotateX(-Math.PI / 2);
    pane.rotateZ(Math.PI);
    pane.scale(1, -1, 1);
    pane.translate(h.x, h.y + h.h, -0.06);
    pane.rotateY(turn);
    pane.translate(...at);
    kit.glass.add(pane);
  }
}

/** A slab lying along z, tipped about z by `tilt`, its middle at a point. */
export function slab(
  long: number,
  thick: number,
  wide: number,
  tilt: number,
  x: number,
  y: number,
  z: number,
): ExtrudeGeometry {
  const s = new Shape();
  s.moveTo(-wide / 2, -thick / 2);
  s.lineTo(wide / 2, -thick / 2);
  s.lineTo(wide / 2, thick / 2);
  s.lineTo(-wide / 2, thick / 2);
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth: long, bevelEnabled: false });
  g.translate(0, 0, -long / 2);
  g.rotateZ(-tilt);
  g.translate(x, y, z);
  return g;
}
