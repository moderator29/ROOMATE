/**
 * The sheet the towers' shadows lie on (`TowerShadows.tsx`), open round the player.
 *
 * Near him the sheet is clear, for the sun's own shadow map draws there. Clear
 * or not, it was worked out and laid over the ground for every point, and the
 * ground near him is most of the ground in the picture. So it has a square
 * hole that goes where he goes, inside what is clear anyway.
 */

import { PlaneGeometry } from 'three';
import { TOWER_SHADOW } from '@roomate/content';

const HALF = TOWER_SHADOW.span / 2;
/** Half the hole's side: its corners just reach where the shadow starts to show. */
export const HOLE_M = TOWER_SHADOW.fadeFrom / Math.SQRT2;

/** Nine cells without the middle one. The four points round the hole are moved by the shader. */
export function openSheet(): PlaneGeometry {
  const sheet = new PlaneGeometry(TOWER_SHADOW.span, TOWER_SHADOW.span, 3, 3);
  const at = sheet.getAttribute('position');
  const cut = (v: number): number => (Math.abs(v) > HALF - 1 ? v : Math.sign(v) * HOLE_M);
  for (let i = 0; i < at.count; i += 1) at.setXY(i, cut(at.getX(i)), cut(at.getY(i)));
  const all = [...(sheet.index?.array ?? [])];
  /* Two triangles a cell, row by row: the fifth is the hole. */
  sheet.setIndex(all.filter((_, i) => Math.floor(i / 6) !== 4));
  return sheet;
}

/**
 * Follows `three`'s begin_vertex: takes the hole to the player, and the picture
 * stays where it lies on the ground. The sheet is laid flat, so its y is -z.
 */
export const FOLLOW_GLSL = /* glsl */ `
  vec2 besideHim = clamp(position.xy + vec2(uFocus.x, -uFocus.z), ${(-HALF).toFixed(1)}, ${HALF.toFixed(1)});
  transformed.xy = mix(position.xy, besideHim, step(abs(position.xy), vec2(${(HALF - 1).toFixed(1)})));
  vAlphaMapUv = transformed.xy / ${TOWER_SHADOW.span.toFixed(1)} + 0.5;
`;
