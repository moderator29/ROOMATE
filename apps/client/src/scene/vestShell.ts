/**
 * A vest as a garment, not a tube.
 *
 * The coordinator's review of 14 December: the hi-vis read as a rigid yellow
 * cylinder round the trunk. A real vest follows the body: it flares a little
 * at the hem, narrows to the shoulders, opens in a V at the front, is cut
 * away under the arms and is thin. This builds that shell as one smooth
 * surface over the trunk, with an inner face so the inside shows through the
 * neck and the armholes, and bands that follow the same curve.
 *
 * Everything is in the kit's own space (`GARMENT_FIT.body`), which the scene
 * then stretches to the trunk each raccoon measures.
 */

import { BufferGeometry, Float32BufferAttribute } from 'three';

export interface ShellSpec {
  /** Half the width and half the depth of the trunk the shell is drawn round. */
  readonly rx: number;
  readonly rz: number;
  readonly top: number;
  readonly bottom: number;
  /** Width at the hem, as a share of the trunk: a little drape. */
  readonly hemFlare: number;
  /** Width at the shoulder line, as a share of the trunk. */
  readonly shoulderTaper: number;
  /** Half the front opening, in radians, at the hem and at the neck. */
  readonly gapHem: number;
  readonly gapNeck: number;
  /** Where up the shell (0 hem, 1 shoulder) the armholes start, and their half width. */
  readonly armholeFrom: number;
  readonly armholeHalf: number;
}

/** Columns round and rows up. Enough for a smooth curve, no more. */
const ROUND = 36;
const UP = 10;

/** How wide the shell is at a height, as a share of the trunk. */
function widthAt(spec: ShellSpec, v: number): number {
  if (v < 0.55) return spec.hemFlare + (1 - spec.hemFlare) * (v / 0.55);
  return 1 + (spec.shoulderTaper - 1) * ((v - 0.55) / 0.45);
}

/** Shortest angle between two directions round the trunk. */
function apart(a: number, b: number): number {
  const d = Math.abs(a - b) % (Math.PI * 2);
  return d > Math.PI ? Math.PI * 2 - d : d;
}

/** Whether the cloth is there at this point: not in the front opening, not in an armhole. */
export function clothAt(spec: ShellSpec, v: number, theta: number): boolean {
  const neckFrom = 0.5;
  const gap =
    v < neckFrom
      ? spec.gapHem
      : spec.gapHem + (spec.gapNeck - spec.gapHem) * ((v - neckFrom) / (1 - neckFrom));
  if (apart(theta, 0) < gap) return false;
  if (v > spec.armholeFrom) {
    const open = spec.armholeHalf * Math.min(1, (v - spec.armholeFrom) / 0.12);
    if (apart(theta, Math.PI / 2) < open || apart(theta, -Math.PI / 2) < open) return false;
  }
  return true;
}

/**
 * The shell between two heights (0 hem, 1 shoulder), pushed out by `stand`
 * metres. `inner` adds the inside face, `thickness` in from the outside.
 */
export function vestShell(spec: ShellSpec, from = 0, to = 1, stand = 0, inner = 0): BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const index: number[] = [];
  const faces = inner > 0 ? [stand, stand - inner] : [stand];
  const rows = Math.max(1, Math.round(UP * (to - from)));
  faces.forEach((offset, face) => {
    const base = positions.length / 3;
    for (let r = 0; r <= rows; r += 1) {
      const v = from + ((to - from) * r) / rows;
      const y = spec.bottom + v * (spec.top - spec.bottom);
      const w = widthAt(spec, v);
      for (let c = 0; c <= ROUND; c += 1) {
        const theta = (c / ROUND) * Math.PI * 2;
        positions.push(
          Math.sin(theta) * (spec.rx * w + offset),
          y,
          Math.cos(theta) * (spec.rz * w + offset),
        );
        uvs.push(c / ROUND, v);
      }
    }
    for (let r = 0; r < rows; r += 1) {
      const v = from + ((to - from) * (r + 0.5)) / rows;
      for (let c = 0; c < ROUND; c += 1) {
        const theta = ((c + 0.5) / ROUND) * Math.PI * 2;
        if (!clothAt(spec, v, theta)) continue;
        const a = base + r * (ROUND + 1) + c;
        const b = a + 1;
        const d = a + ROUND + 1;
        const e = d + 1;
        /* Outward faces wind one way, the inside face the other. */
        if (face === 0) index.push(a, b, d, b, e, d);
        else index.push(a, d, b, b, d, e);
      }
    }
  });
  const shell = new BufferGeometry();
  shell.setAttribute('position', new Float32BufferAttribute(positions, 3));
  shell.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  shell.setIndex(index);
  shell.computeVertexNormals();
  return shell;
}
