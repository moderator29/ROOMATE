/**
 * What makes a restaurant feel lived in, beyond its furniture (founder,
 * 16 December: "the areas too dry ... make some visible texting in the
 * restaurants"): real pictures in frames on its walls, its lit line over the
 * counter, a board at the door that says something, and plants.
 *
 * Every picture and every word is a cell of the dining print atlas
 * (`print/`), so it is readable and belongs to the room; every pot and
 * leaf goes through the unit's fitter, so none of it is a draw call of its own.
 */

import type { MallMaterialKey } from '../mallMaterials.ts';
import { rgb, type Fitter, type Rgb } from '../fitKit.ts';
import { N, type Cols } from './cols.ts';
import type { RoomPrint } from './print/roomPrint.ts';

/** A frame's moulding: what it is made of, and its colour where the material takes one. */
export interface FrameStyle {
  readonly key: MallMaterialKey;
  readonly colour?: Rgb;
  /** A picture light over each frame: a brass bar with a warm line under it. */
  readonly lit: boolean;
}

/** The middle of a side wall, along the room, and the wall's face across it. */
function sideWall(f: Fitter, s: -1 | 1): { readonly u: number; readonly mid: number } {
  return { u: s * (f.w / 2 - 0.23), mid: f.depth / 2 + 0.4 };
}

/**
 * A framed picture on side wall `s`, its middle `d` into the room and `y`
 * up: `width` along the wall by `height`. The `index`-th of the room's
 * pictures.
 */
export function framed(
  f: Fitter,
  print: RoomPrint,
  c: Cols,
  style: FrameStyle,
  s: -1 | 1,
  d: number,
  y: number,
  width: number,
  height: number,
  index: number,
): void {
  const { u } = sideWall(f, s);
  const face = u - s * 0.006;
  f.put(style.key, face - s * 0.0175, y, d, 0.035, height, width, style.colour);
  /* A pale mount inside the moulding, then the picture. */
  f.card('goods', face - s * 0.037, y, d, width - 0.07, height - 0.07, -s, 0, N.linen);
  f.print(
    face - s * 0.039,
    y,
    d,
    width - 0.13,
    height - 0.13,
    -s,
    0,
    print.art(index, width, height),
  );
  if (!style.lit) return;
  f.put('brass', face - s * 0.08, y + height / 2 + 0.07, d, 0.05, 0.03, width * 0.55);
  f.card('goodsGlow', face - s * 0.1, y + height / 2 + 0.055, d, width * 0.5, 0.012, -s, 0, c.glow);
}

/**
 * Pictures hung down both side walls between `from` and `to` (metres in
 * from the glass), alternating portrait and landscape, at eye height over
 * whatever stands against the wall.
 */
export function gallery(
  f: Fitter,
  print: RoomPrint,
  c: Cols,
  style: FrameStyle,
  from: number,
  to: number,
  y = 2.25,
): void {
  let index = 0;
  for (const s of [-1, 1] as const) {
    const n = Math.max(2, Math.floor((to - from) / 1.5));
    for (let k = 0; k < n; k += 1) {
      const d = from + (k + 0.5) * ((to - from) / n);
      const tall = (k + (s > 0 ? 1 : 0)) % 2 === 0;
      framed(f, print, c, style, s, d, y, tall ? 0.62 : 0.86, tall ? 0.82 : 0.62, index);
      index += 1;
    }
  }
}

/**
 * The house's lit line high on the left wall, over the pictures, where it
 * is read from the doors and the length of the room: the tube in the room's
 * own colour on a clear backing.
 */
export function neonLine(f: Fitter, print: RoomPrint, colour: Rgb, top: number): void {
  const { u, mid } = sideWall(f, -1);
  const width = Math.min(f.depth - 3.2, 3.6);
  const height = 0.56;
  const y = Math.min(top - 0.75, 3.5);
  const face = u + 0.03;
  f.card('glass', face, y, mid, width + 0.2, height + 0.12, 1, 0);
  for (const sd of [-1, 1])
    for (const sy of [-1, 1])
      f.put('steel', face - 0.012, y + sy * (height / 2), mid + sd * (width / 2), 0.04, 0.02, 0.02);
  f.print(face + 0.004, y, mid, width, height, 1, 0, print.neon(width, height, colour), true);
}

/**
 * A folding board standing just inside the doors, beside the walk, its
 * notice facing the people coming in: the first thing anybody reads.
 */
export function doorBoard(f: Fitter, print: RoomPrint, c: Cols, u: number, d: number): void {
  const w = 0.44;
  const h = 0.62;
  f.put('goods', u, 0.42, d, w + 0.04, 0.8, 0.05, c.wood);
  f.put('goods', u, 0.02, d + 0.12, w, 0.04, 0.03, c.wood);
  f.print(u, 0.5, d - 0.028, w - 0.04, h - 0.14, 0, -1, print.notice(w - 0.04, h - 0.14));
  f.print(
    u,
    0.86,
    d - 0.028,
    w - 0.04,
    0.09,
    0,
    -1,
    print.line('Welcome in', w - 0.04, 0.09, c.wallTrim),
  );
}

/** Pot colours that go with any room: terracotta, glazed white, charcoal. */
const POTS: readonly Rgb[] = [rgb('#b4643f'), rgb('#efebe4'), rgb('#3a3a3c')];

/**
 * A potted plant: a tapered pot, soil and crossed leaf cards round a stem.
 * `height` is the whole plant's; a tall one is a fig by a wall, a short one
 * sits on a ledge or a counter.
 */
export function plant(f: Fitter, u: number, d: number, height: number, seed: number, y = 0): void {
  const pot = POTS[seed % POTS.length] ?? POTS[0];
  const r = Math.min(0.24, 0.1 + height * 0.08);
  const potH = Math.min(0.5, r * 1.8);
  f.cyl('goods', u, y, d, r * 0.78, potH, pot, r, 14);
  f.cyl('soil', u, y + potH - 0.03, d, r * 0.92, 0.03);
  const crown = height - potH;
  if (crown > 0.6) f.cyl('bark', u, y + potH, d, 0.018, crown * 0.7);
  const leaves = Math.round(6 + crown * 8);
  for (let i = 0; i < leaves; i += 1) {
    const t = i / leaves;
    const angle = i * 2.39996 + seed;
    const reach = r * (0.4 + ((i * 7) % 5) * 0.18);
    const size = 0.28 + crown * 0.22 + ((i * 3) % 4) * 0.04;
    f.card(
      'leafCard',
      u + Math.cos(angle) * reach,
      y + potH + crown * (0.25 + t * 0.6),
      d + Math.sin(angle) * reach,
      size,
      size,
      Math.cos(angle * 1.7),
      Math.sin(angle * 1.7),
    );
  }
}
