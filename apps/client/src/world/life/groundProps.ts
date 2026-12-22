/**
 * What a sweeper has swept up: a low heap of snow in winter or of leaves the
 * rest of the year, and the same thing trodden about once somebody has walked
 * through it. Shapes for the crowd's one props draw (`crowdProps.ts`), so a
 * pile is no draw call of its own.
 */

import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Matrix4,
  OctahedronGeometry,
  Quaternion,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { hashUnit } from './crowdCasting.ts';

export const GROUND_PROPS = [
  'snow-pile',
  'snow-trodden',
  'snow-swept',
  'leaf-pile',
  'leaf-trodden',
] as const;
export type GroundProp = (typeof GROUND_PROPS)[number];

/** Metres: a heap a broom makes, not one a plough does. */
export const PILE = { radius: 0.46, height: 0.21, troddenM: 0.85 } as const;

type Tint = readonly [r: number, g: number, b: number];

/* Swept snow has the pavement in it: short of white, greyer at the foot and in the hollows. */
const SNOW: Tint = [0.78, 0.82, 0.9];
const SNOW_SHADE: Tint = [0.45, 0.49, 0.57];
/* Wet paving where the broom has been, and what it left at the edges. */
const PAVING: Tint = [0.17, 0.18, 0.2];
const PAVING_EDGE: Tint = [0.33, 0.35, 0.38];
const LEAF_BED: Tint = [0.3, 0.16, 0.07];
const LEAVES: readonly Tint[] = [
  [0.78, 0.33, 0.07],
  [0.86, 0.52, 0.12],
  [0.55, 0.2, 0.06],
  [0.68, 0.45, 0.16],
  [0.42, 0.36, 0.13],
];

const ZERO = new Vector3();

function mixed(from: Tint, to: Tint, share: number): Tint {
  const k = Math.min(1, Math.max(0, share));
  return [
    from[0] + (to[0] - from[0]) * k,
    from[1] + (to[1] - from[1]) * k,
    from[2] + (to[2] - from[2]) * k,
  ];
}

function tinted(geometry: BufferGeometry, tint: (y: number) => Tint): BufferGeometry {
  const flat = geometry.index === null ? geometry : geometry.toNonIndexed();
  const at = flat.getAttribute('position');
  const colours = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i += 1) colours.set(tint(at.getY(i)), i * 3);
  flat.setAttribute('color', new BufferAttribute(colours, 3));
  return flat;
}

/** How high the heap is at a share of its radius, this way round: a slumped top and a ragged foot. */
function heapHeight(share: number, angle: number): number {
  const lumps =
    1 +
    0.2 * share * Math.sin(angle * 3 + 1) +
    0.16 * share * Math.sin(angle * 7 + share * 9) +
    0.09 * Math.sin(share * 14 + angle * 2);
  return PILE.height * Math.max(0, 1 - share * share) ** 1.25 * lumps;
}

/** How far round the heap he has got, metres. */
const SWEPT_M = 1.05;

const RINGS = 7;
const SEGMENTS = 22;

/** The heap itself: rings out from the top, each point pushed about by the ripple. */
function heap(): BufferGeometry {
  const positions: number[] = [0, heapHeight(0, 0), 0];
  const uvs: number[] = [0.5, 0.5];
  const index: number[] = [];
  for (let r = 1; r <= RINGS; r += 1) {
    const share = r / RINGS;
    for (let s = 0; s < SEGMENTS; s += 1) {
      const angle = (s / SEGMENTS) * Math.PI * 2;
      const ragged = 1 + 0.1 * Math.sin(angle * 5 + 2) + 0.07 * Math.sin(angle * 9);
      const out = PILE.radius * share * ragged;
      positions.push(Math.cos(angle) * out, heapHeight(share, angle), Math.sin(angle) * out);
      uvs.push(0.5 + Math.cos(angle) * share * 0.5, 0.5 + Math.sin(angle) * share * 0.5);
      const next = (s + 1) % SEGMENTS;
      const here = 1 + (r - 1) * SEGMENTS;
      if (r === 1) index.push(0, here + next, here + s);
      else {
        const in0 = here - SEGMENTS;
        index.push(in0 + s, in0 + next, here + s, in0 + next, here + next, here + s);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/** Bits lying about: how many, how far out, and how high the ground under each is. */
function strewn(
  salt: string,
  count: number,
  reach: number,
  bit: (n: number) => BufferGeometry,
  lift: (share: number, angle: number) => number,
): BufferGeometry[] {
  const place = new Matrix4();
  const spin = new Quaternion();
  const up = new Vector3(0, 1, 0);
  const lean = new Quaternion();
  const across = new Vector3();
  return Array.from({ length: count }, (_, n) => {
    const roll = (what: string): number => hashUnit(`${salt}:${what}:${String(n)}`);
    const angle = roll('angle') * Math.PI * 2;
    const share = Math.sqrt(roll('share'));
    spin.setFromAxisAngle(up, roll('spin') * Math.PI * 2);
    across.set(Math.cos(angle), 0, Math.sin(angle));
    lean.setFromAxisAngle(across, (roll('lean') - 0.5) * 0.9);
    const size = 0.6 + roll('size') * 0.8;
    const shape = bit(n).applyMatrix4(
      place.compose(ZERO, lean.multiply(spin), new Vector3(size, size, size)),
    );
    shape.translate(
      Math.cos(angle) * share * reach,
      lift(share, angle),
      Math.sin(angle) * share * reach,
    );
    return shape;
  });
}

/** The paving he has cleared: wet and dark in the middle, streaked with snow where the broom turns. */
function cleared(): BufferGeometry {
  const positions = [0, 0, 0];
  const uvs = [0.5, 0.5];
  const colours: number[] = [...PAVING];
  const index: number[] = [];
  const around = 48;
  const rings = [0.8, 1] as const;
  rings.forEach((share, r) => {
    for (let s = 0; s < around; s += 1) {
      const angle = (s / around) * Math.PI * 2;
      const ragged = 1 + 0.08 * Math.sin(angle * 4 + 1) + (r * 0.12 - 0.04) * Math.sin(angle * 13);
      const out = SWEPT_M * share * ragged;
      positions.push(Math.cos(angle) * out, 0, Math.sin(angle) * out);
      uvs.push(0.5 + Math.cos(angle) * share * 0.5, 0.5 + Math.sin(angle) * share * 0.5);
      colours.push(...(r === 0 ? PAVING : PAVING_EDGE));
      const next = (s + 1) % around;
      const here = 1 + r * around;
      if (r === 0) index.push(0, here + next, here + s);
      else {
        const inner = here - around;
        index.push(inner + s, inner + next, here + s, inner + next, here + next, here + s);
      }
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  geometry.setAttribute('color', new BufferAttribute(new Float32Array(colours), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry.toNonIndexed();
}

const flat = (): number => 0.012;
const onHeap = (share: number, angle: number): number => heapHeight(share, angle) + 0.008;

function lump(n: number): BufferGeometry {
  const one = new OctahedronGeometry(0.062, 0);
  one.scale(1, 0.75, 1);
  return tinted(one, () => (n % 3 === 0 ? SNOW_SHADE : SNOW));
}

function leaf(n: number): BufferGeometry {
  const one = new BoxGeometry(0.075, 0.004, 0.05);
  return tinted(one, () => LEAVES[n % LEAVES.length] ?? LEAF_BED);
}

export function groundGeometry(kind: GroundProp): BufferGeometry {
  const parts = ((): BufferGeometry[] => {
    switch (kind) {
      case 'snow-pile':
        return [
          tinted(heap(), (y) => mixed(SNOW_SHADE, SNOW, (y / PILE.height) * 1.5)),
          ...strewn(kind, 26, PILE.radius * 1.2, lump, onHeap),
        ];
      case 'snow-trodden':
        return strewn(kind, 34, PILE.troddenM, lump, flat);
      case 'snow-swept':
        return [cleared()];
      case 'leaf-pile':
        return [tinted(heap(), () => LEAF_BED), ...strewn(kind, 38, PILE.radius, leaf, onHeap)];
      case 'leaf-trodden':
        return strewn(kind, 40, PILE.troddenM, leaf, flat);
    }
  })();
  const merged = mergeGeometries(parts);
  for (const part of parts) part.dispose();
  return merged;
}

const SWEPT_LIFT_M = 0.012;
const at = new Vector3();
const size = new Vector3();
const still = new Quaternion();

/** The heap, `whole` of it left: it loses its height first. */
export function placePile(
  point: { readonly x: number; readonly z: number },
  ground: number,
  whole: number,
  out: Matrix4,
): Matrix4 {
  const wide = 0.55 + 0.45 * whole;
  return out.compose(at.set(point.x, ground, point.z), still, size.set(wide, whole, wide));
}

/** The cleared paving, a hair over the snow it was cleared of. */
export function placeSwept(
  point: { readonly x: number; readonly z: number },
  ground: number,
  out: Matrix4,
): Matrix4 {
  return out.compose(at.set(point.x, ground + SWEPT_LIFT_M, point.z), still, size.set(1, 1, 1));
}

/** What is not in the heap is on the ground round it. */
export function placeTrodden(
  point: { readonly x: number; readonly z: number },
  ground: number,
  whole: number,
  out: Matrix4,
): Matrix4 {
  const spread = 0.35 + 0.65 * (1 - whole);
  return out.compose(at.set(point.x, ground, point.z), still, size.set(spread, 1 - whole, spread));
}
