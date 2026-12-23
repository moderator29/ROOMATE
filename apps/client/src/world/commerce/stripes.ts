/** A sheet of striped canvas as one geometry: runs along x in bands, falls along z from its back edge. */

import type { BufferGeometry } from 'three';
import { boxAt, mergeTinted } from './tinted.ts';

const THICK = 0.035;

export function mergedStripes(
  width: number,
  reach: number,
  bands: number,
  one: string,
  other: string,
): BufferGeometry {
  const step = width / bands;
  return mergeTinted(
    Array.from({ length: bands }, (_, i) => [
      boxAt([step, THICK, reach], [-width / 2 + step * (i + 0.5), 0, reach / 2]),
      i % 2 === 0 ? one : other,
    ]),
  );
}
