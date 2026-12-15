/**
 * Street cars from Sketchfab, refined into one file the traffic can batch.
 *
 *   tsx tools/world/refine-vehicles.ts <raw dir> <out.glb>
 *
 * `<raw dir>` holds one extracted Sketchfab glTF folder per car, named for
 * the car (`kiri10/scene.gltf` …). Every car in it is by one author and
 * shares one set of trim textures, which is what lets the whole street draw
 * in a handful of batches. For each car this:
 *
 * - drops the number plates and badges (no plate or make ever ships);
 * - bakes every node into world space and turns the car nose to +Z,
 *   centred on the origin with its tyres on y = 0, in real metres;
 * - joins the parts into one primitive per material class (`paint`,
 *   `under`, `cabin`, `glass`, `lamp`, `lamp-off`, `tyre`), and names each
 *   mesh `<car>.<class>`;
 * - adds a far level of detail (`<car>.far.<class>`): no cabin, simplified;
 * - gives the paint one plain white clearcoat material, so the client tints
 *   it per car, and drops the specular extension and tiled flake maps.
 *
 * Then every car is merged, identical textures and materials are shared,
 * textures go to 1024 px WebP, and the geometry is meshopt-compressed.
 */

import { readdirSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import {
  Document,
  type Material,
  type Node,
  type Primitive,
  type mat4,
} from '@gltf-transform/core';
import {
  dedup,
  unpartition,
  joinPrimitives,
  meshopt,
  mergeDocuments,
  prune,
  simplifyPrimitive,
  textureCompress,
  transformPrimitive,
  weld,
} from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { gltfIO } from '../assets/glb-facts.ts';

type PartClass = 'paint' | 'under' | 'cabin' | 'glass' | 'lamp' | 'lamp-off' | 'tyre';

/** How much of each class the far level keeps, as a share of its triangles. */
const FAR_SHARE: Readonly<Record<PartClass, number>> = {
  paint: 0.3,
  under: 0.15,
  cabin: 0,
  glass: 0.5,
  lamp: 0.4,
  'lamp-off': 0,
  tyre: 0.12,
};

function classOf(material: string, mesh: string): PartClass | null {
  if (/Numberplate|Carbadge/i.test(material)) return null;
  if (/bodymat/i.test(material)) return 'paint';
  if (/UCB_BOTTOM/.test(material)) return 'under';
  if (/UCB_Interiors/.test(material)) return 'cabin';
  if (/Transperent/.test(material)) return 'glass';
  if (/UCB_Lights_and_Glass/.test(material))
    return /Headlights|Brakelights|Taillights/i.test(mesh) ? 'lamp' : 'lamp-off';
  if (/Tire/.test(material)) return 'tyre';
  throw new Error(`Unclassified material ${material} on ${mesh}`);
}

interface Bounds {
  min: [number, number, number];
  max: [number, number, number];
}

function boundsOf(prims: readonly Primitive[]): Bounds {
  const min: [number, number, number] = [Infinity, Infinity, Infinity];
  const max: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  const v: [number, number, number] = [0, 0, 0];
  for (const prim of prims) {
    const position = prim.getAttribute('POSITION');
    if (position === null) continue;
    for (let i = 0; i < position.getCount(); i += 1) {
      position.getElement(i, v);
      for (let k = 0; k < 3; k += 1) {
        min[k] = Math.min(min[k] ?? 0, v[k] ?? 0);
        max[k] = Math.max(max[k] ?? 0, v[k] ?? 0);
      }
    }
  }
  return { min, max };
}

function centreOf(b: Bounds): [number, number, number] {
  return [(b.min[0] + b.max[0]) / 2, (b.min[1] + b.max[1]) / 2, (b.min[2] + b.max[2]) / 2];
}

/** A column-major 4x4: rotate about Y by `angle`, then translate. */
function yawThenMove(angle: number, move: readonly [number, number, number]): mat4 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, move[0], move[1], move[2], 1];
}

/** One material per class, identical across cars so `dedup` shares them. */
function canonical(doc: Document, part: PartClass, from: Material): Material {
  const made = doc.createMaterial(part);
  const base = from.getBaseColorTexture();
  const roughMap = from.getMetallicRoughnessTexture();
  if (part === 'paint') {
    made.setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(0.35).setRoughnessFactor(0.32);
    return made;
  }
  if (base !== null) made.setBaseColorTexture(base);
  if (roughMap !== null && part !== 'glass' && part !== 'lamp' && part !== 'lamp-off')
    made.setMetallicRoughnessTexture(roughMap);
  /* Fixed factors, not the source's, which differ by a hair per car and would split the batches. */
  const metal = part === 'tyre' ? 1 : 0;
  const rough = part === 'lamp' || part === 'lamp-off' ? 0.08 : 1;
  made.setMetallicFactor(metal).setRoughnessFactor(rough);
  if (part === 'glass') {
    made.setAlphaMode('BLEND').setBaseColorFactor([1, 1, 1, 0.82]).setRoughnessFactor(0.04);
  }
  if (part === 'lamp' && base !== null) {
    made.setEmissiveTexture(base).setEmissiveFactor([1, 1, 1]);
  }
  return made;
}

async function refineCar(name: string, path: string): Promise<Document> {
  const io = await gltfIO();
  const doc = await io.read(path);
  const root = doc.getRoot();
  const scene = root.getDefaultScene() ?? root.listScenes()[0];
  if (scene === undefined) throw new Error(`${name}: no scene`);

  /* Bake every part into world space, classed by its material. */
  const parts = new Map<PartClass, Primitive[]>();
  const headlamps: Primitive[] = [];
  const meshNodes: Node[] = [];
  scene.traverse((node) => {
    if (node.getMesh() !== null) meshNodes.push(node);
  });
  for (const node of meshNodes) {
    const mesh = node.getMesh();
    if (mesh === null) continue;
    const world = node.getWorldMatrix();
    for (const prim of mesh.listPrimitives()) {
      const material = prim.getMaterial();
      const part = classOf(material?.getName() ?? '', mesh.getName());
      if (part === null) continue;
      const copy = prim.clone();
      transformPrimitive(copy, world);
      const list = parts.get(part) ?? [];
      list.push(copy);
      parts.set(part, list);
      if (/Headlights/i.test(mesh.getName())) headlamps.push(copy);
    }
  }

  /* Nose to +Z, centred, tyres on the ground. */
  const all = [...parts.values()].flat();
  const box = boundsOf(all);
  const centre = centreOf(box);
  const alongX = box.max[0] - box.min[0] > box.max[2] - box.min[2];
  const lamp = centreOf(boundsOf(headlamps.length > 0 ? headlamps : all));
  const noseSign = alongX ? Math.sign(lamp[0] - centre[0]) : Math.sign(lamp[2] - centre[2]);
  /* Yaw that carries the nose direction onto +Z. */
  const yaw = alongX ? (noseSign > 0 ? -Math.PI / 2 : Math.PI / 2) : noseSign > 0 ? 0 : Math.PI;
  const toOrigin = yawThenMove(0, [-centre[0], -box.min[1], -centre[2]]);
  const turn = yawThenMove(yaw, [0, 0, 0]);
  for (const prim of all) {
    transformPrimitive(prim, toOrigin);
    transformPrimitive(prim, turn);
  }
  const placed = boundsOf(all);
  const length = placed.max[2] - placed.min[2];
  const width = placed.max[0] - placed.min[0];
  const height = placed.max[1] - placed.min[1];
  if (length < 2.5 || length > 9 || width > length) {
    throw new Error(`${name}: implausible size ${length.toFixed(2)} x ${width.toFixed(2)} m`);
  }

  /* One mesh per class, near and far, on fresh nodes under a fresh scene. */
  const out = doc.createScene(name);
  for (const [part, prims] of parts) {
    const material = canonical(doc, part, prims[0]?.getMaterial() ?? doc.createMaterial());
    for (const prim of prims) prim.setMaterial(material);
    const joined = joinPrimitives(prims);
    const near = doc.createMesh(`${name}.${part}`).addPrimitive(joined);
    out.addChild(doc.createNode(`${name}.${part}`).setMesh(near));
    const share = FAR_SHARE[part];
    if (share > 0) {
      const farMesh = doc.createMesh(`${name}.far.${part}`).addPrimitive(joined.clone());
      out.addChild(doc.createNode(`${name}.far.${part}`).setMesh(farMesh));
    }
  }
  /* The old hierarchy goes; only the new scene is kept. */
  for (const old of root.listScenes()) if (old !== out) old.dispose();
  root.setDefaultScene(out);
  out.setExtras({ length, width, height });
  await doc.transform(prune(), weld());
  await MeshoptSimplifier.ready;
  for (const mesh of root.listMeshes()) {
    const match = /\.far\.(.+)$/.exec(mesh.getName());
    if (match === null) continue;
    const part = match[1] as PartClass;
    for (const prim of mesh.listPrimitives()) {
      simplifyPrimitive(prim, {
        simplifier: MeshoptSimplifier,
        ratio: FAR_SHARE[part],
        error: 0.01,
      });
    }
  }
  /* The flake maps and specular extension are the source's, not ours. */
  for (const extension of root.listExtensionsUsed()) {
    const id = extension.extensionName;
    if (
      id === 'KHR_materials_specular' ||
      id === 'KHR_materials_clearcoat' ||
      id === 'KHR_texture_transform'
    )
      extension.dispose();
  }
  await doc.transform(prune());
  console.log(
    `${name}: ${length.toFixed(2)} x ${width.toFixed(2)} x ${height.toFixed(2)} m, ${parts.size} classes`,
  );
  return doc;
}

async function main(): Promise<void> {
  const [rawDir, outPath] = process.argv.slice(2);
  if (rawDir === undefined || outPath === undefined) {
    throw new Error('usage: refine-vehicles.ts <raw dir> <out.glb>');
  }
  const io = await gltfIO();
  const target = new Document();
  const cars = readdirSync(rawDir)
    .filter((name) => existsSync(join(rawDir, name, 'scene.gltf')))
    .sort();
  for (const car of cars) {
    const refined = await refineCar(car, join(rawDir, car, 'scene.gltf'));
    mergeDocuments(target, refined);
  }
  /* One scene holding every car's nodes. */
  const root = target.getRoot();
  const scenes = root.listScenes();
  const merged = target.createScene('street-cars');
  const sizes: Record<string, unknown> = {};
  for (const scene of scenes) {
    sizes[scene.getName()] = scene.getExtras();
    for (const child of scene.listChildren()) merged.addChild(child);
    scene.dispose();
  }
  merged.setExtras({ cars: sizes });
  root.setDefaultScene(merged);
  await MeshoptEncoder.ready;
  await target.transform(
    unpartition(),
    dedup(),
    prune(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 82 }),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
  );
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, await io.writeBinary(target));
  console.log(`wrote ${outPath}`);
}

await main();
