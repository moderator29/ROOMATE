/**
 * Short words for the shapes nearly every shop good is made of: a turned
 * body, a capped bar, a bevelled box, a folded cloth, a coil of flex. Each
 * takes `fine` first and gives its light form when that is false.
 */

import { type BufferGeometry, Quaternion, Vector3 } from 'three';
import {
  type At,
  block,
  type Corner,
  cut,
  eased,
  flat,
  oval,
  PROUD,
  rod,
  roundedRect,
  type Section,
  set,
  sheet,
  spun,
  wrapped,
} from './form.ts';
import type { LabelId } from './labelArt.ts';
import { type Piece, print } from './piece.ts';

interface TurnOf extends Section {
  /** Sides near the lens, and across the shop. */
  readonly near?: number;
  readonly far?: number;
  /** Steps in each rounded corner. */
  readonly ease?: number;
}

/** A turned body from its corners, bottom to top, standing on its first height. */
export function turned(
  fine: boolean,
  corners: readonly Corner[],
  { near = 20, far = 8, ease = 2, ...section }: TurnOf = {},
): BufferGeometry {
  return spun(eased(corners, fine ? ease : 0), fine ? near : far, section);
}

/** A disc or a drum, `tall` high, its edges eased by `edge`. */
export const drum = (
  fine: boolean,
  r: number,
  tall: number,
  edge = 0.002,
  how: TurnOf = {},
): BufferGeometry =>
  turned(
    fine,
    [
      [0, 0],
      [r, 0, edge],
      [r, tall, edge],
      [0, tall],
    ],
    { ease: 1, ...how },
  );

/** A straight bar with closed ends, from one point to another. `end` tapers it. */
export function bar(fine: boolean, from: At, to: At, r: number, near = 8, end = r): BufferGeometry {
  const [a, b] = [new Vector3(...from), new Vector3(...to)];
  const way = b.sub(a);
  const long = way.length();
  const turn = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), way.normalize());
  return spun(
    [
      [0, 0],
      [r, 0],
      [end, long],
      [0, long],
    ],
    fine ? near : r > 0.032 ? 7 : r > 0.016 ? 4 : 3,
  )
    .applyQuaternion(turn)
    .translate(...from);
}

/** A box with one soft edge: the cheap one, for anything small or many. */
export const box = (fine: boolean, size: At, edge: number, at: At): BufferGeometry =>
  block(size, edge, at, fine, 1);

/** A board with rounded corners, standing up and facing +z, its middle at `at`. */
export const board = (
  fine: boolean,
  size: At,
  corner: number,
  bevel: number,
  at: At = [0, 0, 0],
): BufferGeometry =>
  cut(roundedRect(size[0], size[1], corner, fine ? 4 : 1), size[2], bevel, fine).translate(...at);

/** Lays a board that was drawn facing +z on its back: its face up, its top away. */
export const laid = (shape: BufferGeometry, lift = 0): BufferGeometry =>
  shape.rotateX(-Math.PI / 2).translate(0, lift, 0);

/** Turns something made upright to point its top at +z: a lens, a knob, a dial. */
export const facing = (shape: BufferGeometry, at: At): BufferGeometry =>
  shape.rotateX(Math.PI / 2).translate(...at);

/** A bent wire or tube. */
export const wire = (
  fine: boolean,
  points: readonly At[],
  thick: number,
  along = 14,
  closed = false,
): BufferGeometry => rod(points, thick, fine ? along : Math.min(along, 4), fine ? 6 : 3, closed);

/** Flex wound into a lying coil, `turns` deep. */
export function coil(
  fine: boolean,
  r: number,
  turns: number,
  thick: number,
  at: At,
  deep = 1,
): BufferGeometry {
  const steps = 8;
  const count = fine ? turns : Math.min(2, turns);
  const points: At[] = Array.from({ length: Math.round(count * steps) + 1 }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    const k = r + ((i * 7) % 5) * thick * 0.12;
    return [
      at[0] + Math.sin(a) * k,
      at[1] + thick + (i / steps) * thick * (fine ? 1.5 : 2),
      at[2] + Math.cos(a) * k * deep,
    ];
  });
  return rod(points, thick, Math.round(count * (fine ? 14 : 7)), fine ? 5 : 3);
}

/** Cloth folded once: two thicknesses at the sides and one round fold at the front. */
export function folded(fine: boolean, size: At, at: At, turn = 0): BufferGeometry[] {
  const [w, h, d] = size;
  const ply = h / 2;
  const leaves = [-1, 1].map((side) =>
    box(fine, [w, ply, d - ply], ply * 0.42, [0, h / 2 + (side * ply) / 2, -ply / 2]),
  );
  const roll = sheet(1, fine ? 8 : 3, (u, v) => {
    const a = (v - 0.5) * Math.PI;
    return [
      (u - 0.5) * (w - ply * 0.5),
      h / 2 + Math.sin(a) * ply,
      d / 2 - ply + Math.cos(a) * ply,
    ];
  });
  return [...leaves, roll].map((shape) => set(shape, at, [0, turn, 0]));
}

/** A printed cloth's top: a patch lying just clear of a fold. */
export const patch = (
  label: LabelId,
  wide: number,
  deep: number,
  at: At,
  paper: string,
  turn = 0,
): Piece =>
  print(label, set(flat(wide, deep, [0, 0, 0]).rotateX(-Math.PI / 2), at, [0, turn, 0]), paper);

/** A label stuck flat on a front that faces +z. */
export const stuck = (
  label: LabelId,
  wide: number,
  tall: number,
  at: At,
  paper = '#ffffff',
): Piece => print(label, flat(wide, tall, [at[0], at[1], at[2] + PROUD]), paper);

/**
 * A label that follows a turned body's own outline from `low` to `high`, so
 * a waisted bottle never comes through it.
 */
export function hugging(
  fine: boolean,
  label: LabelId,
  corners: readonly Corner[],
  low: number,
  high: number,
  arc: number,
  paper = '#ffffff',
  /** The body's own section and sides, so the label bends where the body does. */
  { near = 20, far = 8, ease = 2, ...section }: TurnOf = {},
): Piece {
  const line = eased(corners, fine ? ease : 0);
  /* The label's points stand on the body's own columns: no corner comes through between them. */
  const side = (Math.PI * 2) / (fine ? near : far);
  const half = Math.max(1, Math.round(arc / 2 / side));
  const reach = (y: number): number => {
    let r = 0;
    line.forEach(([r1, y1], i) => {
      const [r0, y0] = line[i - 1] ?? [r1, y1];
      if (y >= Math.min(y0, y1) && y <= Math.max(y0, y1) && y1 !== y0)
        r = Math.max(r, r0 + ((r1 - r0) * (y - y0)) / (y1 - y0));
    });
    return r + PROUD;
  };
  /* A row at every height the body turns at, or the light one's few corners come through. */
  const rows = fine
    ? Array.from({ length: 6 }, (_, i) => low + ((high - low) * i) / 5)
    : [low, ...line.map(([, y]) => y).filter((y) => y > low + 0.002 && y < high - 0.002), high];
  const strip = rows.map((y): [number, number] => [reach(y), y]);
  return print(label, spun(strip, half * 2, { ...section, arc: half * 2 * side }), paper);
}

/** A label round the front of a turned body. */
export const around = (
  fine: boolean,
  label: LabelId,
  r: number,
  low: number,
  high: number,
  arc: number,
  paper = '#ffffff',
  section: Section = {},
): Piece =>
  print(label, wrapped(r, low, high, arc, fine ? 7 : Math.ceil(arc / 0.45), section), paper);

/** A flat ellipse or circle with thickness, facing +z. */
export const token = (
  fine: boolean,
  rx: number,
  ry: number,
  thick: number,
  bevel: number,
  steps = 20,
): BufferGeometry => cut(oval(rx, ry, fine ? steps : 8), thick, bevel, fine);
