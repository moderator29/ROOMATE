/**
 * The things the mall's people carry and push, each one merged geometry with
 * vertex colours, so a whole mall of them is one instanced draw call.
 *
 * - A paper shopping bag with rope handles, drawn white so the instance
 *   colour (the shop's own) shows; its fold and base a shade darker.
 * - A cleaner's cart: a grey frame on castors, a yellow mop bucket, a mop
 *   standing in it, and a bin bag on the hook.
 *
 * Sizes are for a 1.31 m person (`CHARACTER_SIZE.everyone`): the bag reaches
 * from the hand to above the knee; the cart's handle is at the waist.
 */

import {
  BoxGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  TorusGeometry,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type Rgb = readonly [number, number, number];

function painted(
  geometry: BufferGeometry,
  colour: Rgb,
  x: number,
  y: number,
  z: number,
): BufferGeometry {
  const g = geometry.index === null ? geometry : geometry.toNonIndexed();
  g.translate(x, y, z);
  const count = g.getAttribute('position').count;
  const colours = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) colours.set(colour, i * 3);
  g.setAttribute('color', new Float32BufferAttribute(colours, 3));
  g.deleteAttribute('uv');
  return g;
}

function merged(parts: readonly BufferGeometry[]): BufferGeometry {
  const out = mergeGeometries([...parts], false);
  for (const part of parts) part.dispose();
  return out;
}

/** A shopping bag, its origin at its middle. */
export function bagGeometry(): BufferGeometry {
  const white: Rgb = [1, 1, 1];
  const fold: Rgb = [0.82, 0.82, 0.82];
  const handle = new TorusGeometry(0.06, 0.008, 4, 12, Math.PI);
  return merged([
    painted(new BoxGeometry(0.075, 0.24, 0.2), white, 0, 0, 0),
    painted(new BoxGeometry(0.078, 0.03, 0.202), fold, 0, 0.105, 0),
    painted(handle.rotateY(Math.PI / 2), fold, 0, 0.12, 0),
  ]);
}

/** A cleaner's cart, its origin on the floor at its middle, pushed along +z. */
export function cartGeometry(): BufferGeometry {
  const frame: Rgb = [0.32, 0.34, 0.36];
  const bucket: Rgb = [0.95, 0.74, 0.12];
  const mop: Rgb = [0.72, 0.62, 0.48];
  const bin: Rgb = [0.12, 0.12, 0.13];
  const parts: BufferGeometry[] = [
    painted(new BoxGeometry(0.42, 0.04, 0.62), frame, 0, 0.1, 0),
    painted(new BoxGeometry(0.42, 0.04, 0.5), frame, 0, 0.5, -0.06),
    painted(new BoxGeometry(0.03, 0.62, 0.03), frame, -0.19, 0.42, -0.3),
    painted(new BoxGeometry(0.03, 0.62, 0.03), frame, 0.19, 0.42, -0.3),
    painted(new BoxGeometry(0.42, 0.03, 0.03), frame, 0, 0.72, -0.31),
    painted(new CylinderGeometry(0.15, 0.13, 0.26, 12), bucket, 0, 0.25, 0.14),
    painted(new BoxGeometry(0.025, 1.0, 0.025), mop, 0.05, 0.62, 0.14),
    painted(new BoxGeometry(0.22, 0.3, 0.18), bin, 0, 0.68, -0.1),
  ];
  for (const x of [-0.17, 0.17])
    for (const z of [-0.25, 0.25])
      parts.push(
        painted(new CylinderGeometry(0.04, 0.04, 0.03, 8).rotateZ(Math.PI / 2), frame, x, 0.04, z),
      );
  return merged(parts);
}
