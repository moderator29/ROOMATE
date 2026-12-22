/** One material's worth of a food, already shaped and in its place. */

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
export const print = (label: LabelId, shape: BufferGeometry): Piece => ({
  surface: 'print',
  colour: '#ffffff',
  shape: labelled(label, shape),
});

/** What a food is made of, near and far. */
export type FoodMaker = (fine: boolean) => Piece[];
