/**
 * One lump of ploughed snow, shaped like snow and not like a pipe.
 *
 * The kerb bank was smooth squashed balls overlapping into a white tube,
 * and the founder circled it: "Is that snow?" (16 December, follow-up 5).
 * Snow in his references is thick, soft and uneven: lumpy wind-shaped tops,
 * slumped edges, grey tyre-dirty slush only at its foot. So the lump is a
 * sphere pushed about by seeded noise at two scales, pressed flat where it
 * meets the road, leaned a little downwind, and coloured from a dirty grey
 * foot up to a clean white top. Pure, so it is tested without a renderer.
 */

import { BufferAttribute, Color, IcosahedronGeometry, type BufferGeometry } from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { KERB_SNOW } from '@roomate/content';

/** 0 to 1 from a lattice point, the same on every device. */
function lattice(x: number, y: number, z: number, salt: number): number {
  const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + salt * 19.19) * 43758.5453;
  return v - Math.floor(v);
}

const fade = (t: number): number => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Smooth 3D value noise, 0 to 1. */
export function snowNoise(x: number, y: number, z: number, salt = 0): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = fade(x - ix);
  const fy = fade(y - iy);
  const fz = fade(z - iz);
  const corner = (dx: number, dy: number, dz: number): number =>
    lattice(ix + dx, iy + dy, iz + dz, salt);
  const x00 = mix(corner(0, 0, 0), corner(1, 0, 0), fx);
  const x10 = mix(corner(0, 1, 0), corner(1, 1, 0), fx);
  const x01 = mix(corner(0, 0, 1), corner(1, 0, 1), fx);
  const x11 = mix(corner(0, 1, 1), corner(1, 1, 1), fx);
  return mix(mix(x00, x10, fy), mix(x01, x11, fy), fz);
}

/**
 * A lump of unit size (about a metre across before the instance's scale),
 * its base at y = 0. `salt` gives a differently shaped lump.
 */
export function snowLumpGeometry(salt = 0): BufferGeometry {
  const k = KERB_SNOW.lump;
  /* Welded, so the pushed surface stays one soft skin and shades smooth, not in facets. */
  const sphere = new IcosahedronGeometry(0.5, k.detail);
  sphere.deleteAttribute('normal');
  sphere.deleteAttribute('uv');
  const geometry = mergeVertices(sphere);
  sphere.dispose();
  const position = geometry.getAttribute('position');
  const colours = new Float32Array(position.count * 3);
  const dirty = new Color(KERB_SNOW.slush);
  const clean = new Color(KERB_SNOW.colour);
  const tone = new Color();
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    /* Big lumps and small knobbles: a soft surface that is never smooth. */
    const big = snowNoise(x * k.bigScale, y * k.bigScale, z * k.bigScale, salt) - 0.5;
    const small = snowNoise(x * k.smallScale, y * k.smallScale, z * k.smallScale, salt + 7) - 0.5;
    const push = 1 + big * k.bigAmount + small * k.smallAmount;
    let px = x * push;
    let py = y * push;
    const pz = z * push;
    /* Pressed into the road below; the top slumps to a lower, wider crest. */
    py = py < 0 ? py * k.foot : py * k.crest;
    /* Wind-shaped: the crest leans downwind. */
    px += Math.max(0, py) * k.lean;
    position.setXYZ(i, px, py + 0.5 * k.foot * 0.5, pz);
    /* Dirty grey at the foot where the tyres threw it, clean on top, a few grey flecks. */
    const height = py + 0.5 * k.foot * 0.5;
    const up = Math.min(1, Math.max(0, (height - k.dirtyTo * 0.4) / k.dirtyTo));
    const fleck = snowNoise(x * 11, y * 11, z * 11, salt + 3) > 0.78 ? 0.35 : 0;
    tone.copy(dirty).lerp(clean, Math.max(0, fade(up) - fleck));
    colours[i * 3] = tone.r;
    colours[i * 3 + 1] = tone.g;
    colours[i * 3 + 2] = tone.b;
  }
  position.needsUpdate = true;
  geometry.setAttribute('color', new BufferAttribute(colours, 3));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}
