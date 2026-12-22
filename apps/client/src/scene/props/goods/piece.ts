/** One material's worth of a thing, already shaped and in its place. */

import { type BufferGeometry, Color } from 'three';
import type { Surface } from '../shapes.tsx';
import type { LabelId } from './labelArt.ts';
import { INK } from './labelPen.ts';
import { labelled } from './labels.ts';

export interface Piece {
  readonly surface: Surface;
  readonly colour: string;
  readonly shape: BufferGeometry;
  /** What is printed on it, if it wears a label. */
  readonly label?: LabelId;
}

export const matte = (colour: string, shape: BufferGeometry): Piece => ({
  surface: 'solid',
  colour,
  shape,
});
export const gloss = (colour: string, shape: BufferGeometry): Piece => ({
  surface: 'gloss',
  colour,
  shape,
});
export const glass = (colour: string, shape: BufferGeometry): Piece => ({
  surface: 'glass',
  colour,
  shape,
});
/** Lit from inside: a bulb, a standby light. */
export const glow = (colour: string, shape: BufferGeometry): Piece => ({
  surface: 'glow',
  colour,
  shape,
});
const glare = (hex: string): number => {
  const { r, g, b } = new Color(hex);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** How far apart ink and the paper it is on are: 1 is the same, 21 black on white. */
export const contrast = (paper: string): number => (glare(paper) + 0.05) / (glare(INK) + 0.05);

/** Prints that are the thing's own cloth, metal or keys: the tint is the point, nobody reads them. */
export const PATTERNS: ReadonlySet<LabelId> = new Set<LabelId>([
  'stripes',
  'gingham',
  'dots',
  'weave',
  'holes',
  'keys',
  'dial',
  'piano',
]);

/** Ink needs at least this much between it and its paper to be read from a step away. */
export const READABLE = 3.6;

/** A paper pale enough for ink: the colour asked for, let down with white until it reads. */
function pale(paper: string): string {
  const colour = new Color(paper);
  const white = new Color('#ffffff');
  while (contrast(`#${colour.getHexString()}`) < READABLE) colour.lerp(white, 0.08);
  return `#${colour.getHexString()}`;
}

/** Printed from the goods' sheet. `paper` tints it: ink stays dark, paper takes the colour. */
export const print = (label: LabelId, shape: BufferGeometry, paper = '#ffffff'): Piece => ({
  surface: 'goods-print',
  colour: PATTERNS.has(label) ? paper : pale(paper),
  shape: labelled(label, shape),
  label,
});

/** The colours one thing is made in: its body first, then what trims it. */
export type Way = readonly string[];

/** What a thing is made of, near and far, in one of its colours. */
export type GoodsMaker = (fine: boolean, way: Way) => Piece[];
