/**
 * Calm a raccoon whose fur is sculpted and painted as big overlapping tufts.
 *
 *   pnpm tsx tools/characters/soften-fur.ts <in.glb> <out.glb> [radius] [shade] [paint]
 *
 * With shade and paint both 0 it only turns the front of the face forward
 * (`faceForward`), which is safe on any raccoon.
 *
 * Each tuft is its own little hill with its own baked shadow: pale in the
 * middle, dark along the rim. Under a bright key light every one catches a
 * highlight on top and a dark line underneath, and a back seen up close
 * reads as a pinecone. The outline is fine; the shading and the paint are
 * not.
 *
 * Nothing moves. Every vertex, UV, joint and weight stays where it is.
 *
 * - `shade`: the shading normals lean toward their average over a small
 *   ball (`radius`, as a share of his height), so the light rolls over the
 *   back as one soft shape instead of catching every tuft.
 * - `paint`: the colour map keeps its fine fur grain, but the tuft-sized
 *   light and dark (the baked shadow on each tuft) is pulled toward the
 *   average colour of the fur around it in 3D, across UV islands.
 *
 * Hands, feet and the front of the face are left exactly as they were, so
 * the face paint, the fingers and the toes stay crisp.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { NodeIO, type Primitive, type Texture } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';

type V3 = [number, number, number];

const KEEP = new Set([
  'LeftHand',
  'RightHand',
  'LeftFoot',
  'RightFoot',
  'LeftToeBase',
  'RightToeBase',
  'LeftToe_End',
  'RightToe_End',
]);
const FACE = new Set(['Head', 'headfront', 'HeadTop_End']);

/** How far a texel may sit outside its triangle and still belong to it, so island rims are covered. */
const RIM = 0.03;

/** How wide, in texels of a 1024 map, the outline lift looks for the fur round a dark line. */
const OUTLINE_SIGMA = 4;

/** Where a joint sits in the mesh: the origin of the inverse of its column-major inverse-bind matrix. */
function jointOrigin(m: readonly number[]): V3 {
  const g = (i: number): number => m[i] ?? 0;
  const [a, b, c, d, e, f, h, i, k] = [g(0), g(4), g(8), g(1), g(5), g(9), g(2), g(6), g(10)];
  const det = a * (e * k - f * i) - b * (d * k - f * h) + c * (d * i - e * h);
  const inv = [
    (e * k - f * i) / det,
    (c * i - b * k) / det,
    (b * f - c * e) / det,
    (f * h - d * k) / det,
    (a * k - c * h) / det,
    (c * d - a * f) / det,
    (d * i - e * h) / det,
    (b * h - a * i) / det,
    (a * e - b * d) / det,
  ];
  const t: V3 = [g(12), g(13), g(14)];
  const row = (r: number): number =>
    -((inv[r * 3] ?? 0) * t[0] + (inv[r * 3 + 1] ?? 0) * t[1] + (inv[r * 3 + 2] ?? 0) * t[2]);
  return [row(0), row(1), row(2)];
}

/** Every point within `r` of a query, by a hash grid of cell size `r`. */
function ballQuery(
  points: Float32Array,
  r: number,
): (x: number, y: number, z: number, visit: (i: number, d: number) => void) => void {
  const cell = (x: number): number => Math.floor(x / r);
  const grid = new Map<string, number[]>();
  for (let i = 0; i < points.length / 3; i++) {
    const key = `${cell(points[i * 3] ?? 0)},${cell(points[i * 3 + 1] ?? 0)},${cell(points[i * 3 + 2] ?? 0)}`;
    const list = grid.get(key);
    if (list) list.push(i);
    else grid.set(key, [i]);
  }
  return (x, y, z, visit) => {
    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++)
        for (let dz = -1; dz <= 1; dz++)
          for (const i of grid.get(`${cell(x) + dx},${cell(y) + dy},${cell(z) + dz}`) ?? []) {
            const d = Math.hypot(
              (points[i * 3] ?? 0) - x,
              (points[i * 3 + 1] ?? 0) - y,
              (points[i * 3 + 2] ?? 0) - z,
            );
            if (d <= r) visit(i, d);
          }
  };
}

/** Walk the texels a UV triangle covers, with their barycentric weights. */
function rasterise(
  uv: readonly [number, number][],
  size: number,
  visit: (texel: number, w: V3) => void,
): void {
  const [a, b, c] = uv.map(([u, v]) => [u * size, v * size] as const) as [
    readonly [number, number],
    readonly [number, number],
    readonly [number, number],
  ];
  const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
  if (Math.abs(area) < 1e-9) return;
  const x0 = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])) - 1);
  const x1 = Math.min(size - 1, Math.ceil(Math.max(a[0], b[0], c[0])) + 1);
  const y0 = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1])) - 1);
  const y1 = Math.min(size - 1, Math.ceil(Math.max(a[1], b[1], c[1])) + 1);
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const px = x + 0.5,
        py = y + 0.5;
      const w0 = ((b[0] - px) * (c[1] - py) - (c[0] - px) * (b[1] - py)) / area;
      const w1 = ((c[0] - px) * (a[1] - py) - (a[0] - px) * (c[1] - py)) / area;
      const w2 = 1 - w0 - w1;
      if (w0 >= -RIM && w1 >= -RIM && w2 >= -RIM) visit(y * size + x, [w0, w1, w2]);
    }
}

interface Body {
  P: Float32Array;
  N: Float32Array;
  /** 1 where the vertex is fur we may soften. */
  free: Uint8Array;
  /** The ball radius in mesh units. */
  r: number;
  /** 1 where the vertex hangs from the head. */
  onHead: Uint8Array;
}

function readBody(prim: Primitive, names: readonly string[], fwd: V3, radius: number): Body | null {
  const pos = prim.getAttribute('POSITION');
  const nrm = prim.getAttribute('NORMAL');
  const J = prim.getAttribute('JOINTS_0');
  const W = prim.getAttribute('WEIGHTS_0');
  if (!pos || !nrm || !J || !W) return null;
  const n = pos.getCount();
  const P = new Float32Array(n * 3);
  const N = new Float32Array(n * 3);
  const free = new Uint8Array(n);
  const onHead = new Uint8Array(n);
  const e: number[] = [],
    j: number[] = [],
    w: number[] = [];
  let lo = Infinity,
    hi = -Infinity;
  for (let v = 0; v < n; v++) {
    pos.getElement(v, e);
    P.set([e[0] ?? 0, e[1] ?? 0, e[2] ?? 0], v * 3);
    lo = Math.min(lo, e[1] ?? 0);
    hi = Math.max(hi, e[1] ?? 0);
    nrm.getElement(v, e);
    N.set([e[0] ?? 0, e[1] ?? 0, e[2] ?? 1], v * 3);
    J.getElement(v, j);
    W.getElement(v, w);
    let b = 0;
    for (let k = 1; k < 4; k++) if ((w[k] ?? 0) > (w[b] ?? 0)) b = k;
    const bone = names[j[b] ?? 0] ?? '';
    if (FACE.has(bone)) onHead[v] = 1;
    if (KEEP.has(bone)) continue;
    if (FACE.has(bone) && (e[0] ?? 0) * fwd[0] + (e[2] ?? 0) * fwd[2] > -0.1) continue;
    free[v] = 1;
  }
  return { P, N, free, onHead, r: radius * (hi - lo) };
}

/** How far forward of the head joint, as a share of the face's reach, the front of the face starts. */
const FRONT_SHARE = 0.45;
/** The least a normal on the front of the face may face forward (the cosine of its angle to straight ahead). */
const MIN_FORWARD = 0.95;

/**
 * Turns the front of the face to face the front. A generated face carries
 * sharp little ridges and recesses (the Student's sculpted brow tufts, the
 * seat of his own glasses) whose sides face out sideways or backwards. The
 * cool kicker light behind him caught one of them and painted a blue-violet
 * smear over the Boss Lady's left brow. Every normal on the front of the
 * face that faces the front less than `MIN_FORWARD` is turned to face it
 * exactly that much, keeping the way it leans across the face, so the face
 * is lit from the front and the kicker only ever finds the cheeks' edge. The ears and the
 * crown sit behind that line and keep their own.
 */
function faceForward(prim: Primitive, body: Body, head: V3 | null, fwd: V3): number {
  const nrm = prim.getAttribute('NORMAL');
  if (!nrm || !head) return 0;
  const { P, N, onHead } = body;
  const ahead = (v: number): number =>
    ((P[v * 3] ?? 0) - head[0]) * fwd[0] +
    ((P[v * 3 + 1] ?? 0) - head[1]) * fwd[1] +
    ((P[v * 3 + 2] ?? 0) - head[2]) * fwd[2];
  let reach = 0;
  for (let v = 0; v < onHead.length; v++) if (onHead[v]) reach = Math.max(reach, ahead(v));
  /* By place, not by bone: the brow's fur is weighted to the neck as often as to the head. */
  const onFace = (v: number): boolean =>
    ahead(v) >= FRONT_SHARE * reach && Math.abs((P[v * 3 + 1] ?? 0) - head[1]) <= 1.5 * reach;
  let count = 0;
  for (let v = 0; v < onHead.length; v++) {
    if (!onFace(v)) continue;
    const n: V3 = [N[v * 3] ?? 0, N[v * 3 + 1] ?? 0, N[v * 3 + 2] ?? 1];
    const facing = n[0] * fwd[0] + n[1] * fwd[1] + n[2] * fwd[2];
    if (facing >= MIN_FORWARD) continue;
    /* Keep which way it leans across the face; set how far it faces forward to exactly MIN_FORWARD. */
    const across = n.map((x, k) => x - facing * (fwd[k] ?? 0));
    const acrossLength = Math.hypot(...across);
    const side = Math.sqrt(1 - MIN_FORWARD * MIN_FORWARD);
    nrm.setElement(
      v,
      across.map(
        (x, k) =>
          (acrossLength > 1e-6 ? (x / acrossLength) * side : 0) + MIN_FORWARD * (fwd[k] ?? 0),
      ),
    );
    count++;
  }
  return count;
}

function softenShading(prim: Primitive, body: Body, strength: number): number {
  const nrm = prim.getAttribute('NORMAL');
  if (!nrm || strength <= 0) return 0;
  const { P, N, free, r } = body;
  const near = ballQuery(P, r);
  let count = 0;
  for (let v = 0; v < free.length; v++) {
    if (!free[v]) continue;
    const own: V3 = [N[v * 3] ?? 0, N[v * 3 + 1] ?? 0, N[v * 3 + 2] ?? 1];
    const sum: V3 = [0, 0, 0];
    near(P[v * 3] ?? 0, P[v * 3 + 1] ?? 0, P[v * 3 + 2] ?? 0, (u, d) => {
      const nu: V3 = [N[u * 3] ?? 0, N[u * 3 + 1] ?? 0, N[u * 3 + 2] ?? 0];
      // Only the same side of the body: an arm must not borrow the chest.
      if (nu[0] * own[0] + nu[1] * own[1] + nu[2] * own[2] < 0) return;
      const k = 1 - d / r;
      sum[0] += nu[0] * k;
      sum[1] += nu[1] * k;
      sum[2] += nu[2] * k;
    });
    const avg = Math.hypot(...sum);
    if (avg < 1e-6) continue;
    const mix = sum.map((x, a) => (x / avg) * strength + (own[a] ?? 0) * (1 - strength));
    const len = Math.hypot(...mix) || 1;
    nrm.setElement(
      v,
      mix.map((x) => x / len),
    );
    count++;
  }
  return count;
}

async function softenPaint(
  prim: Primitive,
  texture: Texture,
  body: Body,
  strength: number,
): Promise<number> {
  const uvAttr = prim.getAttribute('TEXCOORD_0');
  const indices = prim.getIndices()?.getArray();
  const image = texture.getImage();
  if (!uvAttr || !indices || !image || strength <= 0) return 0;
  const { data, info } = await sharp(image)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const size = info.width;
  if (info.height !== size) throw new Error('soften-fur expects a square colour map');
  const px = new Float32Array(data);
  const uv: [number, number][] = [];
  const e: number[] = [];
  for (let v = 0; v < uvAttr.getCount(); v++) {
    uvAttr.getElement(v, e);
    uv.push([e[0] ?? 0, e[1] ?? 0]);
  }
  const { P, free, r } = body;
  const tris = indices.length / 3;
  const corner = (t: number, c: number): number => indices[t * 3 + c] ?? 0;
  const soft = (t: number): boolean =>
    !!free[corner(t, 0)] && !!free[corner(t, 1)] && !!free[corner(t, 2)];

  // Mean colour and texel count of every triangle.
  const mean = new Float32Array(tris * 3);
  const weight = new Float32Array(tris);
  const centre = new Float32Array(tris * 3);
  for (let t = 0; t < tris; t++) {
    const vs = [corner(t, 0), corner(t, 1), corner(t, 2)];
    for (let a = 0; a < 3; a++)
      centre[t * 3 + a] = vs.reduce((s, v) => s + (P[v * 3 + a] ?? 0), 0) / 3;
    rasterise(
      vs.map((v) => uv[v] ?? [0, 0]),
      size,
      (texel) => {
        for (let a = 0; a < 3; a++)
          mean[t * 3 + a] = (mean[t * 3 + a] ?? 0) + (px[texel * 3 + a] ?? 0);
        weight[t] = (weight[t] ?? 0) + 1;
      },
    );
  }

  // Per vertex: its own colour (the triangles that touch it) and the fur's colour around it (a ball in 3D).
  const n = free.length;
  const own = new Float32Array(n * 3),
    ownW = new Float32Array(n);
  for (let t = 0; t < tris; t++)
    for (let c = 0; c < 3; c++) {
      const v = corner(t, c);
      for (let a = 0; a < 3; a++) own[v * 3 + a] = (own[v * 3 + a] ?? 0) + (mean[t * 3 + a] ?? 0);
      ownW[v] = (ownW[v] ?? 0) + (weight[t] ?? 0);
    }
  const near = ballQuery(centre, r);
  const around = new Float32Array(n * 3);
  for (let v = 0; v < n; v++) {
    const w = ownW[v] ?? 0;
    if (w > 0) for (let a = 0; a < 3; a++) own[v * 3 + a] = (own[v * 3 + a] ?? 0) / w;
    if (!free[v]) continue;
    const sum: V3 = [0, 0, 0];
    let total = 0;
    near(P[v * 3] ?? 0, P[v * 3 + 1] ?? 0, P[v * 3 + 2] ?? 0, (t, d) => {
      if (!soft(t)) return;
      const k = 1 - d / r;
      for (let a = 0; a < 3; a++) sum[a as 0 | 1 | 2] += (mean[t * 3 + a] ?? 0) * k;
      total += (weight[t] ?? 0) * k;
    });
    for (let a = 0; a < 3; a++)
      around[v * 3 + a] = total > 0 ? sum[a as 0 | 1 | 2] / total : (own[v * 3 + a] ?? 0);
  }

  // Shift each texel by (fur around - tuft's own), interpolated across its triangle: the grain stays, the tuft shadow goes.
  const shifted = Float32Array.from(px);
  const mask = new Uint8Array(size * size * 3);
  let count = 0;
  for (let t = 0; t < tris; t++) {
    if (!soft(t)) continue;
    const vs = [corner(t, 0), corner(t, 1), corner(t, 2)];
    rasterise(
      vs.map((v) => uv[v] ?? [0, 0]),
      size,
      (texel, w) => {
        if (!mask[texel * 3]) count++;
        for (let a = 0; a < 3; a++) {
          const shift = vs.reduce(
            (s, v, c) => s + w[c as 0 | 1 | 2] * ((around[v * 3 + a] ?? 0) - (own[v * 3 + a] ?? 0)),
            0,
          );
          shifted[texel * 3 + a] = (px[texel * 3 + a] ?? 0) + strength * shift;
          mask[texel * 3 + a] = 255;
        }
      },
    );
  }

  // The dark line drawn round each tuft is finer than a triangle: lift any texel darker than the fur
  // a few texels round it, blurring inside the fur only so the black between UV islands never bleeds in.
  const raw = { raw: { width: size, height: size, channels: 3 as const } };
  const masked = Uint8Array.from(shifted, (x, i) =>
    mask[i] ? Math.max(0, Math.min(255, Math.round(x))) : 0,
  );
  const blur = async (pixels: Uint8Array): Promise<Buffer> =>
    sharp(pixels, raw).blur(OUTLINE_SIGMA).raw().toBuffer();
  const [blurred, coverage] = await Promise.all([blur(masked), blur(mask)]);
  const out = new Uint8Array(data.length);
  out.set(data);
  for (let i = 0; i < out.length; i++) {
    if (!mask[i]) continue;
    const here = shifted[i] ?? 0;
    const cover = (coverage[i] ?? 0) / 255;
    const local = cover > 0.05 ? (blurred[i] ?? 0) / cover : here;
    const lift = Math.max(0, local - here) * strength;
    out[i] = Math.max(0, Math.min(255, Math.round(here + lift)));
  }
  const webp = await sharp(out, { raw: { width: size, height: size, channels: 3 } })
    .webp({ quality: 90 })
    .toBuffer();
  texture.setImage(new Uint8Array(webp)).setMimeType('image/webp');
  return count;
}

const [input, output, radiusArg, shadeArg, paintArg] = process.argv.slice(2);
if (!input || !output)
  throw new Error('usage: soften-fur.ts <in.glb> <out.glb> [radius] [shade] [paint]');
const RADIUS = Number(radiusArg ?? 0.05);
const SHADE = Number(shadeArg ?? 0.85);
const PAINT = Number(paintArg ?? 0.8);

await MeshoptDecoder.ready;
await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const doc = await io.readBinary(readFileSync(input));

for (const node of doc.getRoot().listNodes()) {
  const mesh = node.getMesh();
  const skin = node.getSkin();
  if (!mesh || !skin) continue;
  const names = skin.listJoints().map((j) => j.getName().replace(/^mixamorig:?/, ''));
  const ibm = skin.getInverseBindMatrices();
  const at = (name: string): V3 | null => {
    const j = names.indexOf(name);
    if (j < 0 || !ibm) return null;
    const m: number[] = [];
    ibm.getElement(j, m);
    return jointOrigin(m);
  };
  const head = at('Head');
  const front = at('headfront');
  const flat: V3 = head && front ? [front[0] - head[0], 0, front[2] - head[2]] : [0, 0, 1];
  const flatLength = Math.hypot(flat[0], flat[2]) || 1;
  const fwd: V3 = [flat[0] / flatLength, 0, flat[2] / flatLength];

  for (const prim of mesh.listPrimitives()) {
    const body = readBody(prim, names, fwd, RADIUS);
    if (!body) continue;
    const texture = prim.getMaterial()?.getBaseColorTexture();
    const texels = texture ? await softenPaint(prim, texture, body, PAINT) : 0;
    const normals = softenShading(prim, body, SHADE);
    const turned = faceForward(prim, body, head, fwd);
    console.log(
      `${node.getName()}: ${normals} normals, ${texels} texels softened; ${turned} face normals turned forward`,
    );
  }
}

writeFileSync(output, await io.writeBinary(doc));
