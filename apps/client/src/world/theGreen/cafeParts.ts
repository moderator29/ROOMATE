/** What the pieces of The Damp Biscuit share: its floor and walls, its paints, and small round things. */

import { Color, CylinderGeometry, LatheGeometry, PlaneGeometry, Vector2 } from 'three';
import { GREEN_COLOURS, GREEN_PLAN } from '@roomate/content';
import type { Kit } from './build.ts';
import { THICK, type At } from './joinery.ts';

const B = GREEN_PLAN.boathouse;

/** The cafe's floor, and the inner faces of its side and back walls. */
export const Y = B.floor;
export const W = B.width / 2 - THICK;
export const BACK = -B.depth + THICK;

export const CAFE_PAINT = {
  green: new Color(GREEN_COLOURS.trim),
  panel: new Color('#35675a'),
  honey: new Color('#d8a868'),
  pale: new Color('#e8cfa0'),
  oak: new Color('#94683c'),
  darkOak: new Color('#5d3f27'),
  top: new Color('#b27a45'),
  iron: new Color('#2b2a2b'),
  copper: new Color('#d9804c'),
  brass: new Color('#d8a748'),
  cream: new Color('#f4ead2'),
  china: new Color('#f5f1e8'),
  mint: new Color('#9cc0b2'),
  sage: new Color('#557f6d'),
  mustard: new Color('#e0b04a'),
  blue: new Color('#4f7f99'),
  red: new Color('#bf4a36'),
  runner: new Color('#8e3529'),
  wheat: new Color('#dcbf8a'),
  tea: new Color('#8a4a22'),
  cocoa: new Color('#4d2a1a'),
  crust: new Color('#cf8f47'),
  gold: new Color('#e2a552'),
  bun: new Color('#c57c36'),
  icing: new Color('#efb0b4'),
  stone: new Color('#b9b0a2'),
  mortar: new Color('#7a6a5c'),
  ember: new Color('#ff4306'),
  flame: new Color('#ff8412'),
  lamp: new Color(GREEN_COLOURS.lamp),
} as const;

/** A round thing turned on a lathe, standing at a point. The profile runs from its foot outside to its top. */
export function turned(
  b: Kit['hall'],
  profile: readonly (readonly [number, number])[],
  at: At,
  colour: Color,
  sides = 14,
): void {
  const g = new LatheGeometry(
    profile.map(([x, y]) => new Vector2(x, y)),
    sides,
  );
  b.add(g.translate(at[0], at[1], at[2]), colour);
}

export function disc(
  b: Kit['hall'],
  radius: number,
  thick: number,
  at: At,
  colour: Color,
  sides = 16,
): void {
  b.add(new CylinderGeometry(radius, radius, thick, sides).translate(at[0], at[1], at[2]), colour);
}

/** The soft shade a thing leaves where it stands: `reach` metres past its foot. */
export function contact(
  kit: Kit,
  x: number,
  z: number,
  width: number,
  depth: number,
  reach: number,
): void {
  const g = new PlaneGeometry(width + reach * 2, depth + reach * 2).rotateX(-Math.PI / 2);
  kit.shade.add(g.translate(x, Y + 0.016, z));
}
