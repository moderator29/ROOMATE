/**
 * An escalator's fixed parts and the shape of one step.
 *
 * The fixed parts (truss cladding, skirts, inner decks, glass balustrades,
 * landing plates and the moving handrails' bodies) are swept along the
 * step path from `@roomate/sim`, so they follow the curve into and out of
 * the incline exactly where the steps do. The steps themselves are one
 * instanced mesh, placed every frame by `Escalators.tsx`.
 */

import { type BufferGeometry, Float32BufferAttribute } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ESCALATOR, MALL_STOREY, mallLevelY, type EscalatorDef } from '@roomate/content';
import { escalatorHeight, escalatorPath, type EscalatorPath } from '@roomate/sim';
import { meteredBox, type MallBuilder } from './mallGeometry.ts';
import type { MallMaterialKey } from './mallMaterials.ts';

export type HandrailKey = 'handrailUp' | 'handrailDown';

/** One storey's step path; every escalator in the mall climbs one storey. */
export const MALL_ESCALATOR_PATH: EscalatorPath = escalatorPath(MALL_STOREY.height);

/** The path's height at `u`, level beyond the comb plates. */
function heightAt(path: EscalatorPath, u: number): number {
  if (u <= 0) return 0;
  if (u >= path.run) return path.rise;
  return escalatorHeight(path, u);
}

/** Points along the path, `lift` above the tread line, from `from` to `to` on plan. */
function line(path: EscalatorPath, from: number, to: number, lift: number): [number, number][] {
  const points: [number, number][] = [];
  const count = 36;
  for (let i = 0; i <= count; i += 1) {
    const u = from + ((to - from) * i) / count;
    points.push([u, heightAt(path, u) + lift]);
  }
  return points;
}

/** Lay one escalator's fixed parts into the shell builder and the handrail builder. */
export function buildEscalator(
  shell: MallBuilder<MallMaterialKey>,
  rails: MallBuilder<HandrailKey>,
  def: EscalatorDef,
): void {
  const path = MALL_ESCALATOR_PATH;
  const y = mallLevelY(def.from);
  const rotY = def.heading === 1 ? 0 : Math.PI;
  const half = ESCALATOR.stepWidth / 2;
  const outer = ESCALATOR.overallWidth / 2;
  const railZ = half + 0.2;
  const lifted = (points: [number, number][]): [number, number][] =>
    points.map(([u, h]) => [u, h + y]);
  const at = (dz: number): { x: number; z: number; rotY: number } => ({
    x: def.x,
    z: def.z + dz,
    rotY,
  });
  for (const side of [-1, 1]) {
    /* Skirt beside the steps, the inner deck over it, the glass, the handrail on top. */
    shell.sweep(
      'steel',
      lifted(line(path, -0.3, path.run + 0.3, -0.1)),
      { height: 0.32, depth: 0.03 },
      at(side * (half + 0.03)),
    );
    shell.sweep(
      'steel',
      lifted(line(path, -0.6, path.run + 0.6, 0.12)),
      { height: 0.12, depth: 0.22 },
      at(side * (half + 0.13)),
    );
    shell.sweep(
      'glass',
      lifted(line(path, -0.5, path.run + 0.5, 0.56)),
      { height: 0.78, depth: 0.02 },
      at(side * railZ),
    );
    /* The side cladding: satin white panels with dark joints every 1.2 m, a
       brushed deck edge on top, so the truss reads as a made thing in the void. */
    shell.sweep(
      'plaster',
      lifted(line(path, -0.9, path.run + 0.9, -0.55)),
      { height: 1.3, depth: 0.04 },
      at(side * outer),
    );
    shell.sweep(
      'steel',
      lifted(line(path, -0.9, path.run + 0.9, 0.06)),
      { height: 0.08, depth: 0.06 },
      at(side * (outer + 0.01)),
    );
    for (let u = 0.6; u < path.run; u += 1.2) {
      const h = heightAt(path, u);
      const cos = Math.cos(rotY);
      shell.box(
        'darkMetal',
        def.x + u * cos,
        y + h - 0.55,
        def.z + side * (outer + 0.025),
        0.03,
        1.25,
        0.01,
      );
    }
    const rail = line(path, -0.75, path.run + 0.75, ESCALATOR.handrailHeight);
    const first = rail[0];
    const last = rail[rail.length - 1];
    if (first !== undefined && last !== undefined) {
      rail.unshift([first[0] - 0.12, first[1] - 0.12], [first[0] - 0.16, first[1] - 0.32]);
      rail.reverse();
      rail.unshift([last[0] + 0.12, last[1] - 0.12], [last[0] + 0.16, last[1] - 0.32]);
      rail.reverse();
    }
    rails.sweep(
      def.direction === 'up' ? 'handrailUp' : 'handrailDown',
      lifted(rail),
      { height: 0.06, depth: 0.09 },
      at(side * railZ),
    );
  }
  /* The clad truss under the incline, and its soffit. */
  shell.sweep(
    'plaster',
    lifted(line(path, 0.2, path.run - 0.2, -0.62)),
    { height: 0.95, depth: ESCALATOR.overallWidth - 0.02 },
    at(0),
  );
  /* A light line down the soffit, so from below it reads as an escalator, not a slab. */
  shell.sweep(
    'lightLine',
    lifted(line(path, 0.6, path.run - 0.6, -1.105)),
    { height: 0.02, depth: 0.12 },
    at(0),
  );
  /* Landing plates with their comb strips, flush with the floor at each end. */
  const cos = Math.cos(rotY);
  for (const [u, h] of [
    [-0.6, 0],
    [path.run + 0.6, path.rise],
  ] as const) {
    shell.box('steel', def.x + u * cos, y + h + 0.006, def.z, 1.2, 0.012, outer * 2 - 0.1);
    shell.box(
      'darkMetal',
      def.x + (u < 0 ? -0.02 : path.run + 0.02) * cos,
      y + h + 0.012,
      def.z,
      0.06,
      0.02,
      ESCALATOR.stepWidth,
    );
  }
}

/**
 * One step: an aluminium tread, the riser at its back, and the yellow
 * demarcation lines on its edges, in one geometry with vertex colours so
 * every step of every escalator is one draw call.
 */
export function stepGeometry(): BufferGeometry {
  const depth = ESCALATOR.stepDepth;
  const width = ESCALATOR.stepWidth;
  const rise = MALL_ESCALATOR_PATH.slope * depth;
  const pieces: [BufferGeometry, readonly [number, number, number]][] = [];
  const grey = [1, 1, 1] as const;
  const yellow = [1.6, 1.25, 0.15] as const;
  const piece = (
    sx: number,
    sy: number,
    sz: number,
    x: number,
    y: number,
    z: number,
    colour: readonly [number, number, number],
  ): void => {
    const geometry = meteredBox(sx, sy, sz, 0);
    geometry.translate(x, y, z);
    pieces.push([geometry, colour]);
  };
  piece(depth - 0.01, 0.04, width, 0, -0.02, 0, grey);
  piece(0.03, rise + 0.02, width, -depth / 2 + 0.015, -rise / 2 - 0.01, 0, grey);
  piece(depth - 0.01, 0.006, 0.05, 0, 0.002, width / 2 - 0.03, yellow);
  piece(depth - 0.01, 0.006, 0.05, 0, 0.002, -width / 2 + 0.03, yellow);
  piece(0.05, 0.006, width, depth / 2 - 0.035, 0.002, 0, yellow);
  const coloured = pieces.map(([geometry, colour]) => {
    const count = geometry.getAttribute('position').count;
    const colours: number[] = [];
    for (let i = 0; i < count; i += 1) colours.push(colour[0], colour[1], colour[2]);
    geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
    return geometry;
  });
  const merged = mergeGeometries(coloured, false);
  for (const geometry of coloured) geometry.dispose();
  if (merged === null) throw new Error('Step geometry failed to merge');
  return merged;
}
