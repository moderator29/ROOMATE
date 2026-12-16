/**
 * Smooth seeded value noise for the snow's shapes (`kerbSnow.ts`): the
 * heaps along a kerb, the lumps on them and the knobbles on their skin.
 * The same on every device, so every player sees the same bank.
 */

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
