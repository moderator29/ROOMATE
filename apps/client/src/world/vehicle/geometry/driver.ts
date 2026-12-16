/**
 * The raccoons inside moving traffic, as much as anyone sees of them through
 * a windscreen or a bus window: a head and the shoulders, low in detail,
 * drawn as two instanced meshes for the whole street.
 *
 * The head carries its own colours (grey fur, the dark mask across the
 * eyes, the pale muzzle and brow, dark ear backs) as vertex colours, so the
 * instance colour only shades the fur lighter or darker from one raccoon to
 * the next. The shoulders are white and take the instance colour whole:
 * each occupant's top. Origin at the head's middle; the face looks down +Z,
 * the way the vehicle drives.
 */

import { BufferGeometry, ConeGeometry, Float32BufferAttribute, SphereGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const FUR = [0.62, 0.62, 0.64] as const;
const MASK = [0.13, 0.12, 0.13] as const;
const PALE = [0.93, 0.91, 0.87] as const;
const EAR = [0.24, 0.23, 0.24] as const;

/** Paint every vertex of a part one colour, or by a rule on its position. */
function paint(
  geometry: BufferGeometry,
  colour: (x: number, y: number, z: number) => readonly [number, number, number],
): BufferGeometry {
  const position = geometry.getAttribute('position');
  const colours: number[] = [];
  for (let i = 0; i < position.count; i += 1) {
    colours.push(...colour(position.getX(i), position.getY(i), position.getZ(i)));
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colours, 3));
  return geometry;
}

function merged(parts: BufferGeometry[]): BufferGeometry {
  const out = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  return out ?? new BufferGeometry();
}

/** A raccoon's head: fur, the mask band over the eyes, a pale muzzle, two ears. */
export function occupantHead(): BufferGeometry {
  const head = new SphereGeometry(0.11, 10, 7);
  head.scale(1.12, 0.95, 1);
  paint(head, (x, y, z) => {
    /* The front of the face: a dark band at eye height, pale above it and below. */
    if (z > 0.045) {
      if (y > -0.01 && y < 0.045) return MASK;
      if (y >= 0.045 && Math.abs(x) < 0.05) return PALE;
      if (y <= -0.01) return PALE;
    }
    return FUR;
  });
  const muzzle = new SphereGeometry(0.05, 7, 5);
  muzzle.scale(0.9, 0.8, 1.2);
  muzzle.translate(0, -0.03, 0.1);
  paint(muzzle, (_x, _y, z) => (z > 0.155 ? MASK : PALE));
  const parts: BufferGeometry[] = [head, muzzle];
  for (const side of [-1, 1]) {
    const ear = new ConeGeometry(0.038, 0.075, 6);
    ear.rotateZ(-side * 0.35);
    ear.translate(side * 0.075, 0.115, -0.01);
    parts.push(paint(ear, () => EAR));
  }
  return merged(parts);
}

/** Shoulders and the top of the chest: one rounded mass under the head, in the instance's colour. */
export function occupantTorso(): BufferGeometry {
  const shoulders = new SphereGeometry(0.2, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.62);
  shoulders.scale(1.1, 0.75, 0.65);
  shoulders.translate(0, -0.28, -0.03);
  const neck = new SphereGeometry(0.075, 8, 5);
  neck.scale(1.1, 1, 0.9);
  neck.translate(0, -0.12, -0.02);
  return merged([shoulders, neck]);
}
