/**
 * The windows' light where it falls on what lies on the pavement.
 *
 * The light itself is a flat sheet a centimetre up (`windowSpill`). Snow that
 * stands higher came through it as a dark strip; lifted over the snow, the
 * sheet lay across everybody's feet like a gold plate. So the sheet stays
 * down, and the snow above it wears the same light on its own faces.
 */

import { BufferAttribute, BufferGeometry } from 'three';
import { FRONTAGE, WINDOW_LIGHT_LIFT_M } from '@roomate/content';

/** Clear of the face it lies on, metres. */
const OVER_M = 0.002;
/** Over this much height, up to the sheet's own, the snow takes the light over from it. */
const TAKE_OVER_M = 0.005;

type Light = readonly [number, number, number];

/** What light the sheets lay at a place on the ground, all of them together. */
function lightAt(sheets: BufferGeometry): (x: number, z: number) => Light {
  const at = sheets.getAttribute('position');
  const colour = sheets.getAttribute('color');
  return (x, z) => {
    const sum: [number, number, number] = [0, 0, 0];
    for (let i = 0; i + 2 < at.count; i += 3) {
      const [ax, az, bx, bz, cx, cz] = [
        at.getX(i),
        at.getZ(i),
        at.getX(i + 1),
        at.getZ(i + 1),
        at.getX(i + 2),
        at.getZ(i + 2),
      ];
      const whole = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (whole === 0) continue;
      const a = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / whole;
      const b = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / whole;
      const c = 1 - a - b;
      if (a < 0 || b < 0 || c < 0) continue;
      sum[0] += a * colour.getX(i) + b * colour.getX(i + 1) + c * colour.getX(i + 2);
      sum[1] += a * colour.getY(i) + b * colour.getY(i + 1) + c * colour.getY(i + 2);
      sum[2] += a * colour.getZ(i) + b * colour.getZ(i + 1) + c * colour.getZ(i + 2);
    }
    return sum;
  };
}

/** The faces of `lying` that stand over the sheets and in their light, in that light. Null when none do. */
export function spillOver(lying: BufferGeometry, sheets: BufferGeometry): BufferGeometry | null {
  const at = lying.getAttribute('position');
  const faces = lying.index;
  if (faces === null) throw new Error('what lies on the pavement has no faces');
  const light = lightAt(sheets);
  const lit = Array.from({ length: at.count }, (_, i): Light => {
    const over = 1 + (at.getY(i) - FRONTAGE.surfaceY - WINDOW_LIGHT_LIFT_M) / TAKE_OVER_M;
    const share = Math.min(1, Math.max(0, over));
    if (share === 0) return [0, 0, 0];
    const [r, g, b] = light(at.getX(i), at.getZ(i));
    return [r * share, g * share, b * share];
  });
  const position: number[] = [];
  const colour: number[] = [];
  for (let f = 0; f < faces.count; f += 3) {
    const corners = [faces.getX(f), faces.getX(f + 1), faces.getX(f + 2)];
    if (corners.every((i) => lit[i]?.[0] === 0)) continue;
    for (const i of corners) {
      position.push(at.getX(i), at.getY(i) + OVER_M, at.getZ(i));
      colour.push(...(lit[i] ?? [0, 0, 0]));
    }
  }
  if (position.length === 0) return null;
  const made = new BufferGeometry();
  made.setAttribute('position', new BufferAttribute(new Float32Array(position), 3));
  made.setAttribute('color', new BufferAttribute(new Float32Array(colour), 3));
  made.computeVertexNormals();
  return made;
}
