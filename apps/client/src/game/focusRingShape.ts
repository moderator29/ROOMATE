/**
 * The ring round the thing in reach, as geometry: one hairline with a faint
 * wash inside it, brighter along three arcs than between them.
 *
 * The old ring was a flat band 7 percent of its own radius, so round a door
 * it was a bright hoop eight centimetres wide and the loudest thing on the
 * floor. This line is the same width in metres round a mug or a sofa. The
 * three arcs are what makes it read as turning while a job runs.
 */

import { BufferAttribute, BufferGeometry, Color } from 'three';

/** Metres out from the ring's own radius, and how solid it is there. */
const PROFILE: readonly { readonly out: number; readonly solid: number }[] = [
  { out: -0.11, solid: 0 },
  { out: -0.014, solid: 0.2 },
  { out: -0.009, solid: 1 },
  { out: 0.009, solid: 1 },
  { out: 0.016, solid: 0 },
];
const SEGMENTS = 72;
const ARCS = 3;
/** How solid the line is between its arcs. */
const BETWEEN = 0.34;

export function focusRingShape(radius: number, colour: string): BufferGeometry {
  const ink = new Color(colour);
  const across = PROFILE.length;
  const points = new Float32Array((SEGMENTS + 1) * across * 3);
  const tints = new Float32Array((SEGMENTS + 1) * across * 4);
  const faces: number[] = [];
  for (let s = 0; s <= SEGMENTS; s += 1) {
    const angle = (s / SEGMENTS) * Math.PI * 2;
    const along = BETWEEN + (1 - BETWEEN) * (0.5 + 0.5 * Math.cos(angle * ARCS));
    PROFILE.forEach(({ out, solid }, p) => {
      const at = s * across + p;
      const r = Math.max(0, radius + out);
      points.set([Math.cos(angle) * r, Math.sin(angle) * r, 0], at * 3);
      tints.set([ink.r, ink.g, ink.b, solid * along], at * 4);
      if (s === SEGMENTS || p === across - 1) return;
      const next = at + across;
      faces.push(at, at + 1, next, next, at + 1, next + 1);
    });
  }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new BufferAttribute(points, 3));
  shape.setAttribute('color', new BufferAttribute(tints, 4));
  shape.setIndex(faces);
  return shape;
}
