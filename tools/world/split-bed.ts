/**
 * Cuts a one-mesh bed model into named parts, so the made duvet can be
 * turned back when somebody sleeps in it:
 * `pnpm exec tsx tools/world/split-bed.ts <bed.glb> [more.glb ...]`.
 *
 * The approved beds are one welded surface with one texture. Nothing about
 * them is redrawn: every triangle keeps its place, its normals and its
 * texture, and is only filed under one of three nodes by where it lies.
 *
 * - `pillow-1`: the pillows, by the head end and above the bedding.
 * - `duvet`: the bedding from the turn-down to the foot, above the frame.
 * - `frame`: everything else, plus one flat sheet laid where the duvet was,
 *   in a white taken from the pillow's own texel, so a bed with its duvet
 *   hidden shows a made sheet and not the inside of the model.
 *
 * The cut lines are shares of the model's own box (`CUT`), measured from its
 * head end, so the same rule cuts the model and its two lighter copies. The
 * head end is the end the tallest thing (the headboard) stands at.
 */

import { type Document, NodeIO, type Primitive } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

/** Shares of the bed's length from the head, and of its height from its lowest point. */
const CUT = {
  /** The pillows lie between these along the bed, and above `pillowFloor`. */
  pillowFrom: 0.045,
  pillowTo: 0.285,
  pillowFloor: 0.615,
  /** The duvet runs from the pillows' edge to the foot, above the frame's rail. */
  duvetFloor: 0.515,
  /** Where the sheet lies once the duvet is gone. */
  sheet: 0.535,
} as const;

type Part = 'frame' | 'duvet' | 'pillow-1';
const PARTS: readonly Part[] = ['frame', 'duvet', 'pillow-1'];

function split(doc: Document, source: Primitive): Record<Part, Primitive> {
  const position = source.getAttribute('POSITION');
  const normal = source.getAttribute('NORMAL');
  const uv = source.getAttribute('TEXCOORD_0');
  const indices = source.getIndices();
  if (position === null || normal === null || uv === null || indices === null) {
    throw new Error('The bed needs positions, normals, one UV set and indices.');
  }
  const count = position.getCount();
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  const p = [0, 0, 0];
  let tallestAt = 0;
  let tallest = -Infinity;
  for (let i = 0; i < count; i += 1) {
    position.getElement(i, p);
    for (let axis = 0; axis < 3; axis += 1) {
      min[axis] = Math.min(min[axis] ?? 0, p[axis] ?? 0);
      max[axis] = Math.max(max[axis] ?? 0, p[axis] ?? 0);
    }
  }
  const long = (max[0] ?? 0) - (min[0] ?? 0) > (max[2] ?? 0) - (min[2] ?? 0) ? 0 : 2;
  const wide = long === 0 ? 2 : 0;
  for (let i = 0; i < count; i += 1) {
    position.getElement(i, p);
    if ((p[1] ?? 0) > tallest) {
      tallest = p[1] ?? 0;
      tallestAt = p[long] ?? 0;
    }
  }
  const length = (max[long] ?? 0) - (min[long] ?? 0);
  const height = (max[1] ?? 0) - (min[1] ?? 0);
  const headAtMin = tallestAt < ((min[long] ?? 0) + (max[long] ?? 0)) / 2;
  /** 0 at the head, 1 at the foot. */
  const along = (value: number): number =>
    headAtMin ? (value - (min[long] ?? 0)) / length : ((max[long] ?? 0) - value) / length;
  const up = (value: number): number => (value - (min[1] ?? 0)) / height;

  const faces: Record<Part, number[]> = { frame: [], duvet: [], 'pillow-1': [] };
  const corner = [0, 0, 0];
  let whiteUv: readonly [number, number] = [0.5, 0.5];
  let whiteHeight = -Infinity;
  for (let t = 0; t < indices.getCount(); t += 3) {
    const tri = [indices.getScalar(t), indices.getScalar(t + 1), indices.getScalar(t + 2)];
    let v = 0;
    let y = 0;
    for (const index of tri) {
      position.getElement(index, corner);
      v += along(corner[long] ?? 0) / 3;
      y += up(corner[1] ?? 0) / 3;
    }
    const part: Part =
      v > CUT.pillowFrom && v < CUT.pillowTo && y > CUT.pillowFloor && y < 0.8
        ? 'pillow-1'
        : v >= CUT.pillowTo && y > CUT.duvetFloor
          ? 'duvet'
          : 'frame';
    faces[part].push(...tri);
    /* The highest point of a pillow is clean white linen: the sheet borrows its texel. */
    if (part === 'pillow-1' && y > whiteHeight) {
      whiteHeight = y;
      const texel = [0, 0];
      uv.getElement(tri[0] ?? 0, texel);
      whiteUv = [texel[0] ?? 0.5, texel[1] ?? 0.5];
    }
  }

  const out = {} as Record<Part, Primitive>;
  for (const part of PARTS) {
    const used = [...new Set(faces[part])];
    const remap = new Map(used.map((index, i) => [index, i]));
    const extra = part === 'frame' ? 4 : 0;
    const positions = new Float32Array((used.length + extra) * 3);
    const normals = new Float32Array((used.length + extra) * 3);
    const uvs = new Float32Array((used.length + extra) * 2);
    const texel = [0, 0];
    used.forEach((index, i) => {
      position.getElement(index, p);
      positions.set(p, i * 3);
      normal.getElement(index, p);
      normals.set(p, i * 3);
      uv.getElement(index, texel);
      uvs.set(texel, i * 2);
    });
    const index = faces[part].map((i) => remap.get(i) ?? 0);
    if (part === 'frame') {
      /* The sheet under the duvet: one quad, a little inside the mattress's edge. */
      const inset = ((max[wide] ?? 0) - (min[wide] ?? 0)) * 0.06;
      const y = (min[1] ?? 0) + height * CUT.sheet;
      const from = headAtMin
        ? (min[long] ?? 0) + length * (CUT.pillowTo - 0.02)
        : (max[long] ?? 0) - length * (CUT.pillowTo - 0.02);
      const to = headAtMin ? (max[long] ?? 0) - length * 0.03 : (min[long] ?? 0) + length * 0.03;
      const corners: readonly (readonly [number, number])[] = [
        [(min[wide] ?? 0) + inset, from],
        [(max[wide] ?? 0) - inset, from],
        [(max[wide] ?? 0) - inset, to],
        [(min[wide] ?? 0) + inset, to],
      ];
      corners.forEach(([across, lengthwise], i) => {
        const at = (used.length + i) * 3;
        positions[at + wide] = across;
        positions[at + 1] = y;
        positions[at + long] = lengthwise;
        normals[at + 1] = 1;
        uvs.set(whiteUv, (used.length + i) * 2);
      });
      const base = used.length;
      /* Wound to face up whichever way the bed lies in its file. */
      const facesUp = (long === 2) === headAtMin;
      index.push(
        ...(facesUp
          ? [base, base + 2, base + 1, base, base + 3, base + 2]
          : [base, base + 1, base + 2, base, base + 2, base + 3]),
      );
    }
    const buffer = doc.getRoot().listBuffers()[0] ?? doc.createBuffer();
    out[part] = doc
      .createPrimitive()
      .setMaterial(source.getMaterial())
      .setAttribute(
        'POSITION',
        doc.createAccessor().setType('VEC3').setArray(positions).setBuffer(buffer),
      )
      .setAttribute(
        'NORMAL',
        doc.createAccessor().setType('VEC3').setArray(normals).setBuffer(buffer),
      )
      .setAttribute(
        'TEXCOORD_0',
        doc.createAccessor().setType('VEC2').setArray(uvs).setBuffer(buffer),
      )
      .setIndices(
        doc.createAccessor().setType('SCALAR').setArray(new Uint32Array(index)).setBuffer(buffer),
      );
  }
  return out;
}

await MeshoptDecoder.ready;
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder,
  'meshopt.encoder': MeshoptEncoder,
});

for (const file of process.argv.slice(2)) {
  const doc = await io.read(file);
  const root = doc.getRoot();
  const holder = root.listNodes().find((node) => node.getMesh() !== null);
  const mesh = holder?.getMesh();
  const source = mesh?.listPrimitives()[0];
  if (holder === undefined || mesh === undefined || mesh === null || source === undefined) {
    throw new Error(`${file} has no mesh to cut.`);
  }
  if (root.listNodes().some((node) => node.getName() === 'duvet')) {
    console.log(file, 'is already cut');
    continue;
  }
  const parts = split(doc, source);
  const report: string[] = [];
  for (const part of PARTS) {
    const node = doc.createNode(part).setMesh(doc.createMesh(part).addPrimitive(parts[part]));
    holder.addChild(node);
    report.push(`${part} ${String((parts[part].getIndices()?.getCount() ?? 0) / 3)}`);
  }
  holder.setMesh(null);
  source.dispose();
  mesh.dispose();
  /* Packed again the way the intake packed it, so the file stays its size. */
  await doc.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await io.write(file, doc);
  console.log(file, report.join(', '), 'triangles');
}
