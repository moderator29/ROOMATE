/** One material's worth of a thing, already shaped and in its place. */

import type { BufferGeometry } from 'three';
import type { Surface } from '../shapes.tsx';
import type { LabelId } from './labelArt.ts';
import { labelled } from './labels.ts';

export interface Piece {
  readonly surface: Surface;
  readonly colour: string;
  readonly shape: BufferGeometry;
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
/** Printed from the goods' sheet. `paper` tints it: ink stays dark, paper takes the colour. */
export const print = (label: LabelId, shape: BufferGeometry, paper = '#ffffff'): Piece => ({
  surface: 'goods-print',
  colour: paper,
  shape: labelled(label, shape),
});

/** The colours one thing is made in: its body first, then what trims it. */
export type Way = readonly string[];

/** What a thing is made of, near and far, in one of its colours. */
export type GoodsMaker = (fine: boolean, way: Way) => Piece[];
