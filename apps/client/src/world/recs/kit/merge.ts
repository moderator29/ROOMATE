/**
 * Parts in, a few merged geometries out: one per material.
 *
 * A street of ten houses is several thousand parts. Drawn one mesh each it
 * would be several thousand draw calls; merged by material it is about a
 * dozen. UVs are laid in metres over the pattern's own size, so slabs, boards
 * and courses come out at their true scale on every face.
 */

import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Euler,
  IcosahedronGeometry,
  Matrix4,
  Quaternion,
  Vector3,
} from 'three';
import { RECS_SURFACES, type SurfaceDef, type RecsSurfaceId } from '@roomate/content';
import { steady, type Part } from './parts.ts';
import { materialKey } from './surfaces.ts';

interface Bucket {
  readonly surface: RecsSurfaceId;
  readonly positions: number[];
  readonly normals: number[];
  readonly uvs: number[];
  readonly colours: number[];
}

export interface MergedBatch {
  readonly key: string;
  /** Any surface in the batch: enough to make its material from. */
  readonly surface: RecsSurfaceId;
  readonly geometry: BufferGeometry;
  readonly triangles: number;
}

const matrix = new Matrix4();
const normalMatrix = new Matrix4();
const quaternion = new Quaternion();
const euler = new Euler();
const point = new Vector3();
const scale = new Vector3();
const colour = new Color();

/* Unit shapes, made once. */
const unitDrum = new CylinderGeometry(0.5, 0.5, 1, 18).toNonIndexed();
const unitCone = new CylinderGeometry(0.02, 0.5, 1, 14).toNonIndexed();
const unitMass = new IcosahedronGeometry(0.5, 1);

/** Each face of a unit box: its normal, and the two axes its UVs run along. */
const BOX_FACES: readonly {
  readonly n: readonly [number, number, number];
  readonly u: readonly [number, number, number];
  readonly v: readonly [number, number, number];
}[] = [
  { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
  { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
  { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0] },
];
const CORNERS: readonly (readonly [number, number])[] = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, -1],
  [1, 1],
  [-1, 1],
];

function pushVertex(
  bucket: Bucket,
  nx: number,
  ny: number,
  nz: number,
  u: number,
  v: number,
): void {
  bucket.positions.push(point.x, point.y, point.z);
  bucket.normals.push(nx, ny, nz);
  bucket.uvs.push(u, v);
  bucket.colours.push(colour.r, colour.g, colour.b);
}

function addBox(bucket: Bucket, part: Part, tile: number): void {
  const size = [part.w, part.h, part.d] as const;
  for (const face of BOX_FACES) {
    point.set(face.n[0], face.n[1], face.n[2]).transformDirection(normalMatrix);
    const nx = point.x;
    const ny = point.y;
    const nz = point.z;
    const uLength =
      Math.abs(face.u[0]) * size[0] + Math.abs(face.u[1]) * size[1] + Math.abs(face.u[2]) * size[2];
    const vLength =
      Math.abs(face.v[0]) * size[0] + Math.abs(face.v[1]) * size[1] + Math.abs(face.v[2]) * size[2];
    /* Start each face's pattern from the part's own place, so neighbours do not line up. */
    const u0 = (part.x + part.z) / tile;
    const v0 = part.y / tile;
    for (const [a, b] of CORNERS) {
      point.set(
        (face.n[0] + face.u[0] * a + face.v[0] * b) * 0.5,
        (face.n[1] + face.u[1] * a + face.v[1] * b) * 0.5,
        (face.n[2] + face.u[2] * a + face.v[2] * b) * 0.5,
      );
      point.applyMatrix4(matrix);
      pushVertex(
        bucket,
        nx,
        ny,
        nz,
        u0 + ((a + 1) / 2) * (uLength / tile),
        v0 + ((b + 1) / 2) * (vLength / tile),
      );
    }
  }
}

function addUnit(
  bucket: Bucket,
  part: Part,
  unit: BufferGeometry,
  tile: number,
  mode: 'smooth' | 'lumpy',
): void {
  const lumpy = mode === 'lumpy';
  const source = unit.index === null ? unit : unit.toNonIndexed();
  const positions = source.getAttribute('position');
  const normals = source.getAttribute('normal');
  const uvs = source.getAttribute('uv');
  const around = (Math.PI * (part.w + part.d)) / 2;
  for (let i = 0; i < positions.count; i += 1) {
    let x = positions.getX(i);
    let y = positions.getY(i);
    let z = positions.getZ(i);
    if (lumpy) {
      /* A leaf mass is never a ball: push each vertex in or out a little, steadily. */
      const bump =
        0.82 + 0.36 * steady(Math.round(x * 50) + part.x, Math.round((y + z) * 50) + part.z);
      x *= bump;
      y *= bump;
      z *= bump;
    }
    /* A leaf mass is shaded round, from its centre: facets would read as a low-poly ball. */
    const length = Math.hypot(x, y, z) || 1;
    const nx = lumpy ? x / length : normals.getX(i);
    const ny = lumpy ? y / length : normals.getY(i);
    const nz = lumpy ? z / length : normals.getZ(i);
    point.set(nx, ny, nz).transformDirection(normalMatrix);
    const tx = point.x;
    const ty = point.y;
    const tz = point.z;
    point.set(x, y, z).applyMatrix4(matrix);
    pushVertex(bucket, tx, ty, tz, (uvs.getX(i) * around) / tile, (uvs.getY(i) * part.h) / tile);
  }
}

/** A light card is one flat quad facing up: its texture is the round falloff. */
function addCard(bucket: Bucket): void {
  for (const [a, b] of CORNERS) {
    point.set(a * 0.5, 0, -b * 0.5).applyMatrix4(matrix);
    pushVertex(bucket, 0, 1, 0, (a + 1) / 2, (b + 1) / 2);
  }
}

/** Merges parts into one geometry per material. */
export function mergeParts(parts: readonly Part[]): MergedBatch[] {
  const buckets = new Map<string, Bucket>();
  for (const part of parts) {
    const def: SurfaceDef = RECS_SURFACES[part.surface];
    const key = materialKey(part.surface);
    let bucket = buckets.get(key);
    if (bucket === undefined) {
      bucket = { surface: part.surface, positions: [], normals: [], uvs: [], colours: [] };
      buckets.set(key, bucket);
    }
    euler.set(part.tiltX ?? 0, part.rotY ?? 0, part.tiltZ ?? 0, 'YXZ');
    quaternion.setFromEuler(euler);
    matrix.compose(
      point.set(part.x, part.y, part.z),
      quaternion,
      scale.set(part.w, part.h, part.d),
    );
    normalMatrix.makeRotationFromQuaternion(quaternion);
    colour.set(part.tint ?? def.colour);
    if (part.shape === 'box') addBox(bucket, part, def.tile);
    else if (def.kind === 'card') addCard(bucket);
    else if (part.shape === 'drum') addUnit(bucket, part, unitDrum, def.tile, 'smooth');
    else if (part.shape === 'cone') addUnit(bucket, part, unitCone, def.tile, 'smooth');
    else addUnit(bucket, part, unitMass, def.tile, 'lumpy');
  }

  const batches: MergedBatch[] = [];
  for (const [key, bucket] of buckets) {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(bucket.positions), 3));
    geometry.setAttribute('normal', new BufferAttribute(new Float32Array(bucket.normals), 3));
    geometry.setAttribute('uv', new BufferAttribute(new Float32Array(bucket.uvs), 2));
    geometry.setAttribute('color', new BufferAttribute(new Float32Array(bucket.colours), 3));
    geometry.computeBoundingSphere();
    batches.push({
      key,
      surface: bucket.surface,
      geometry,
      triangles: bucket.positions.length / 9,
    });
  }
  return batches;
}
