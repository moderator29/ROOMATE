/** A sheet of striped canvas as one geometry: runs along x in bands, falls along z from its back edge. */

import { BoxGeometry, BufferAttribute, Color, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const THICK = 0.035;

export function mergedStripes(
  width: number,
  reach: number,
  bands: number,
  one: string,
  other: string,
): BufferGeometry {
  const step = width / bands;
  const sheets = Array.from({ length: bands }, (_, i) => {
    const band = new BoxGeometry(step, THICK, reach);
    band.translate(-width / 2 + step * (i + 0.5), 0, reach / 2);
    const colour = new Color(i % 2 === 0 ? one : other);
    const count = band.getAttribute('position').count;
    const colours = new Float32Array(count * 3);
    for (let v = 0; v < count; v += 1) colour.toArray(colours, v * 3);
    band.setAttribute('color', new BufferAttribute(colours, 3));
    return band;
  });
  const merged = mergeGeometries(sheets);
  sheets.forEach((sheet) => {
    sheet.dispose();
  });
  return merged;
}
