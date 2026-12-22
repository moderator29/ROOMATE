/**
 * Lift a garment off one of the cast and write it as a file of its own.
 *
 *   pnpm tsx tools/garments/lift.ts <item id> [--preview <picture.jpg>]
 *
 * The cast model is read and never written: the garment is a copy of the
 * triangles `segment` judges to be cloth, with their own vertices, the same
 * 28 joints at the source's rest, and the source's colour map with everything
 * that is not this garment blanked out (so the file carries no fur and
 * compresses to a fraction). Nothing is moved, scaled or smoothed: the game
 * fits it to whoever wears it (`apps/client/src/scene/liftedFit.ts`).
 *
 * `--preview` draws the source with everything that was not taken in pink,
 * without a browser, for checking a new spec.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { Document, type Node, type TypedArray } from '@gltf-transform/core';
import { EXTMeshoptCompression, EXTTextureWebP } from '@gltf-transform/extensions';
import { quantize, reorder } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import { capLoops, letDown, levelEdge, plugCollar, type ClothArrays } from './lib/cap.ts';
import { preview } from './lib/preview.ts';
import { skeletonOf } from './lib/skeleton.ts';
import { segment } from './lib/segment.ts';
import { glbIO, readBody, type Body, type Picture } from './lib/skin.ts';
import { cutSleeves, evenOut } from './lib/tailor.ts';
import { LIFT_SPECS } from './specs.ts';

const CAST = resolve(import.meta.dirname, '../../apps/client/public/assets/raccoon');
const OUT = resolve(import.meta.dirname, '../../apps/client/public/assets/garments');

/** Texels this far outside the garment's own triangles are kept, so filtering never reads black. */
const BLEED = 6;
const WEBP_QUALITY = 80;
/** Side, in texels, of the dark square the caps are coloured from. */
const DARK = 16;

/** The colour map with only the garment's texels left in it. */
async function garmentPicture(
  body: Body,
  kept: Uint8Array,
): Promise<{ webp: Uint8Array; darkUv: [number, number] }> {
  const { width, height, data }: Picture = body.picture;
  const used = new Uint8Array(width * height);
  for (let t = 0; t < kept.length; t += 1) {
    if (kept[t] !== 1) continue;
    const x: number[] = [];
    const y: number[] = [];
    for (let k = 0; k < 3; k += 1) {
      const v = body.index[t * 3 + k] ?? 0;
      x.push((body.uv[v * 2] ?? 0) * width);
      y.push((body.uv[v * 2 + 1] ?? 0) * height);
    }
    const x0 = Math.max(0, Math.floor(Math.min(...x)) - BLEED);
    const x1 = Math.min(width - 1, Math.ceil(Math.max(...x)) + BLEED);
    const y0 = Math.max(0, Math.floor(Math.min(...y)) - BLEED);
    const y1 = Math.min(height - 1, Math.ceil(Math.max(...y)) + BLEED);
    for (let py = y0; py <= y1; py += 1) used.fill(1, py * width + x0, py * width + x1 + 1);
  }
  const out = Buffer.alloc(width * height * 3);
  for (let i = 0; i < used.length; i += 1) {
    if (used[i] !== 1) continue;
    out[i * 3] = data[i * 4] ?? 0;
    out[i * 3 + 1] = data[i * 4 + 1] ?? 0;
    out[i * 3 + 2] = data[i * 4 + 2] ?? 0;
  }
  /* A square nothing uses, left dark: where every cap looks (`cap.ts`). */
  let darkUv: [number, number] | null = null;
  for (let y = 0; y + DARK <= height && darkUv === null; y += DARK) {
    for (let x = 0; x + DARK <= width && darkUv === null; x += DARK) {
      let free = true;
      for (let py = y; py < y + DARK && free; py += 1)
        for (let px = x; px < x + DARK && free; px += 1) free = used[py * width + px] !== 1;
      if (free) darkUv = [(x + DARK / 2) / width, (y + DARK / 2) / height];
    }
  }
  if (darkUv === null) throw new Error('The colour map has no free square for the caps.');
  const webp = await sharp(out, { raw: { width, height, channels: 3 } })
    .webp({ quality: WEBP_QUALITY, effort: 6 })
    .toBuffer();
  return { webp: new Uint8Array(webp), darkUv };
}

/** The source's joints copied into the new file, parents and rest pose kept. */
function copyJoints(body: Body, doc: Document): { joints: Node[]; roots: Node[] } {
  const skin = body.doc.getRoot().listSkins()[0];
  if (skin === undefined) throw new Error('The source has no skin.');
  const source = skin.listJoints();
  const copies = source.map((joint) =>
    doc
      .createNode(joint.getName())
      .setTranslation(joint.getTranslation())
      .setRotation(joint.getRotation())
      .setScale(joint.getScale()),
  );
  const roots: Node[] = [];
  source.forEach((joint, at) => {
    const copy = copies[at];
    if (copy === undefined) return;
    const parent = joint.getParentNode();
    const parentAt = parent === null ? -1 : source.indexOf(parent);
    const parentCopy = copies[parentAt];
    if (parentCopy !== undefined) {
      parentCopy.addChild(copy);
      return;
    }
    /* A joint under something that is not a joint: carry that node's turn, as the armature has. */
    if (parent !== null) {
      const holder = doc
        .createNode(parent.getName())
        .setTranslation(parent.getTranslation())
        .setRotation(parent.getRotation())
        .setScale(parent.getScale());
      holder.addChild(copy);
      roots.push(holder);
    } else roots.push(copy);
  });
  return { joints: copies, roots };
}

async function main(): Promise<void> {
  const [item, ...rest] = process.argv.slice(2);
  const spec = item === undefined ? undefined : LIFT_SPECS[item];
  if (item === undefined || spec === undefined)
    throw new Error(
      `usage: lift <item id> [--preview out.jpg]. Known: ${Object.keys(LIFT_SPECS).join(', ')}`,
    );
  const body = await readBody(resolve(CAST, `${spec.source}.glb`));
  const kept = segment(body, spec);
  const previewAt = rest[0] === '--preview' ? rest[1] : undefined;
  if (previewAt !== undefined)
    await preview([{ ...body, kept }], [0, 45, 180, 225], previewAt, 420);

  /* The garment's own vertices, in the order its triangles first use them. */
  const remap = new Map<number, number>();
  const index: number[] = [];
  for (let t = 0; t < kept.length; t += 1) {
    if (kept[t] !== 1) continue;
    for (let k = 0; k < 3; k += 1) {
      const v = body.index[t * 3 + k] ?? 0;
      let to = remap.get(v);
      if (to === undefined) {
        to = remap.size;
        remap.set(v, to);
      }
      index.push(to);
    }
  }
  const take = (from: ArrayLike<number>, size: number): number[] => {
    const out = new Array<number>(remap.size * size).fill(0);
    for (const [v, to] of remap)
      for (let k = 0; k < size; k += 1) out[to * size + k] = from[v * size + k] ?? 0;
    return out;
  };
  const picture = await garmentPicture(body, kept);
  const cloth: ClothArrays = {
    position: take(body.position, 3),
    normal: take(body.normal, 3),
    uv: take(body.uv, 2),
    joint: take(body.joint, 4),
    weight: take(body.weight, 4),
    index,
  };
  const triangles = index.length / 3;
  if (spec.reach !== undefined) cutSleeves(cloth, spec.reach);
  evenOut(cloth, body.joints, /Shoulder|Arm$|Spine/, 4);
  if (spec.level !== undefined) levelEdge(cloth, spec.level);
  if (spec.letDown !== undefined) letDown(cloth, spec.letDown.from, spec.letDown.by);
  const caps = capLoops(cloth, body.joints, new Set(spec.caps), picture.darkUv);
  if (spec.collarFloor !== undefined) {
    const { jointPosition } = skeletonOf(body);
    const neck = body.joints.indexOf('Neck') * 3;
    plugCollar(
      cloth,
      body.joints.indexOf('Spine2'),
      [jointPosition[neck] ?? 0, jointPosition[neck + 1] ?? 0, jointPosition[neck + 2] ?? 0],
      spec.collarFloor,
      picture.darkUv,
    );
  }

  const doc = new Document();
  doc.createExtension(EXTTextureWebP).setRequired(true);
  const buffer = doc.createBuffer();
  const texture = doc.createTexture(item).setImage(picture.webp).setMimeType('image/webp');
  const sourceMaterial = body.primitive.getMaterial();
  const material = doc
    .createMaterial(item)
    .setBaseColorTexture(texture)
    .setRoughnessFactor(sourceMaterial?.getRoughnessFactor() ?? 0.6)
    .setMetallicFactor(sourceMaterial?.getMetallicFactor() ?? 0);
  const accessor = (name: string, type: 'VEC2' | 'VEC3' | 'VEC4', array: TypedArray) =>
    doc.createAccessor(name).setType(type).setArray(array).setBuffer(buffer);
  const primitive = doc
    .createPrimitive()
    .setMaterial(material)
    .setIndices(
      doc
        .createAccessor('index')
        .setType('SCALAR')
        .setArray(Uint32Array.from(cloth.index))
        .setBuffer(buffer),
    )
    .setAttribute('POSITION', accessor('position', 'VEC3', Float32Array.from(cloth.position)))
    .setAttribute('NORMAL', accessor('normal', 'VEC3', Float32Array.from(cloth.normal)))
    .setAttribute('TEXCOORD_0', accessor('uv', 'VEC2', Float32Array.from(cloth.uv)))
    .setAttribute('JOINTS_0', accessor('joints', 'VEC4', Uint16Array.from(cloth.joint)))
    .setAttribute('WEIGHTS_0', accessor('weights', 'VEC4', Float32Array.from(cloth.weight)));
  const { joints, roots } = copyJoints(body, doc);
  const skin = doc
    .createSkin(item)
    .setInverseBindMatrices(
      doc
        .createAccessor('inverseBind')
        .setType('MAT4')
        .setArray(Float32Array.from(body.inverseBind))
        .setBuffer(buffer),
    );
  for (const joint of joints) skin.addJoint(joint);
  const scene = doc.createScene(item);
  for (const root of roots) scene.addChild(root);
  scene.addChild(
    doc
      .createNode(`garment-${item}`)
      .setMesh(doc.createMesh(item).addPrimitive(primitive))
      .setSkin(skin),
  );
  doc.getRoot().setDefaultScene(scene);
  doc.getRoot().getAsset().generator = 'ROOMATE tools/garments/lift.ts';

  await MeshoptEncoder.ready;
  /*
   * Positions stay as they are: quantising a skinned mesh moves it into a box
   * of its own and hides the move in the bind matrices, and the fit reads
   * both the cloth and its joints in the source raccoon's own space.
   */
  await doc.transform(
    reorder({ encoder: MeshoptEncoder }),
    quantize({ pattern: /^(NORMAL|TEXCOORD|WEIGHTS)/ }),
  );
  doc
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  const io = await glbIO();
  const bytes = await io.writeBinary(doc);
  const to = resolve(OUT, `${item}.glb`);
  mkdirSync(dirname(to), { recursive: true });
  writeFileSync(to, bytes);
  console.log(
    `${item}: ${String(triangles)} triangles of ${spec.source}'s ${String(kept.length)}, ` +
      `${String(caps.length)} open ends capped [${caps.join(', ')}] (${String(cloth.index.length / 3)} triangles in the file), ` +
      `${String(cloth.position.length / 3)} vertices, ${String(bytes.byteLength)} bytes -> ${to}`,
  );
}

void main();
