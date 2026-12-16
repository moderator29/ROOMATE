/**
 * Umbrellas over the crowd in the wet (`SLEET.umbrellaShare`): one
 * instanced mesh for the whole street, so a pavement of umbrellas costs one
 * draw call. Who carries one is a property of the person (`hashUnit` of the
 * id), so the same people put theirs up every wet day and nobody's umbrella
 * blinks on and off as they cross the screen.
 *
 * The canopy is a lathe of eight ribs with a dip between each, so it reads
 * as fabric stretched over ribs rather than a cone; the shaft and the
 * handle are a dark grey that the canopy's colour barely tints.
 */

import {
  BufferAttribute,
  CylinderGeometry,
  DoubleSide,
  LatheGeometry,
  MeshStandardMaterial,
  Vector2,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { FIGURE_HEIGHT_M, SLEET } from '@roomate/content';
import { hashUnit } from './crowdCasting.ts';

const RIBS = 8;

/** Whether this person walks under an umbrella when it is wet, and which colour it is. */
export function umbrellaFor(id: string, share: number): number | null {
  if (share <= 0 || hashUnit(`${id}:umbrella`) >= share) return null;
  const colours = SLEET.umbrellaColours.length;
  return Math.floor(hashUnit(`${id}:canopy`) * colours) % colours;
}

function painted(geometry: BufferGeometry, shade: number): BufferGeometry {
  const count = geometry.getAttribute('position').count;
  const colours = new Float32Array(count * 3).fill(shade);
  geometry.setAttribute('color', new BufferAttribute(colours, 3));
  return geometry.index === null ? geometry : geometry.toNonIndexed();
}

/**
 * One umbrella, its origin at the figure's feet, sized for a figure
 * `FIGURE_HEIGHT_M` tall: scale it by the figure's height over that.
 */
export function umbrellaGeometry(): BufferGeometry {
  const radius = SLEET.umbrellaRadiusM;
  const top = FIGURE_HEIGHT_M + SLEET.umbrellaOverHeadM;
  const profile = [
    new Vector2(0.001, 0.16),
    new Vector2(radius * 0.35, 0.14),
    new Vector2(radius * 0.7, 0.08),
    new Vector2(radius, 0),
    new Vector2(radius * 1.01, -0.015),
  ];
  const canopy = new LatheGeometry(profile, RIBS * 2);
  /* Every other lathe seam is pulled in and down a touch: the fabric sags between ribs. */
  const position = canopy.getAttribute('position');
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const z = position.getZ(i);
    const seam = Math.round(Math.atan2(z, x) / (Math.PI / RIBS));
    if (seam % 2 === 0) continue;
    const r = Math.hypot(x, z) / radius;
    position.setXYZ(i, x * (1 - 0.04 * r), position.getY(i) - 0.025 * r, z * (1 - 0.04 * r));
  }
  canopy.computeVertexNormals();
  canopy.translate(0, top, 0);
  const shaftLength = 0.62;
  const shaft = new CylinderGeometry(0.008, 0.008, shaftLength, 5);
  shaft.translate(0, top + 0.16 - shaftLength / 2, 0);
  const tip = new CylinderGeometry(0.004, 0.009, 0.06, 5);
  tip.translate(0, top + 0.19, 0);
  const handle = new CylinderGeometry(0.016, 0.016, 0.11, 6);
  handle.translate(0, top + 0.16 - shaftLength - 0.04, 0);
  return mergeGeometries([
    painted(canopy, 1),
    painted(shaft, 0.18),
    painted(tip, 0.18),
    painted(handle, 0.1),
  ]);
}

export function umbrellaMaterial(): MeshStandardMaterial {
  /* A wet canopy has a sheen; the underside shows when the camera is low. */
  return new MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.38,
    metalness: 0,
    side: DoubleSide,
  });
}
