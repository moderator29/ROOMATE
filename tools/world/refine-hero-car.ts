/**
 * The hero car: one Sketchfab hatchback refined into a car you can open.
 *
 *   tsx tools/world/refine-hero-car.ts <raw ace11 dir> <out.glb>
 *
 * The source is "Ace '11 - Low Poly model" by DanielZhabotinsky (CC BY 4.0,
 * already in `ASSETS.csv` as a street car). Its body is one shell, so this
 * cuts it into the parts a raccoon needs to get in:
 *
 * - every node baked into one frame: nose to +Z, centred, tyres on y = 0;
 * - plates and badges dropped (no plate or make ever ships);
 * - the shell, its black window trim and its side glass split along the
 *   modelled door shut lines into a static body and four doors, so a door
 *   swings on its own hinge with its window, frame, handle and mirror;
 * - the source's cabin and steering wheel dropped: the client builds a full
 *   interior in code (`apps/client/src/world/vehicles/hero/`);
 * - one wheel kept, recentred on its own axle, for the client to place four
 *   times and turn;
 * - the paint given one plain white clearcoat, tinted per car by the client.
 *
 * Meshes are named `<part>_<material>` (`body_paint`, `door_fl_glass` …) and
 * carry no transform. The hinge lines and the wheel centres go on the
 * scene's extras, so the client never guesses them.
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import {
  Document,
  type Material,
  type Node,
  type Primitive,
  type mat4,
} from '@gltf-transform/core';
import {
  dedup,
  meshopt,
  prune,
  textureCompress,
  transformPrimitive,
  weld,
} from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import { gltfIO } from '../assets/glb-facts.ts';

type Vec3 = [number, number, number];
type Pair = readonly [number, number];

/** What a source mesh becomes. */
type Slot = 'paint' | 'trim' | 'glass' | 'lamp-head' | 'lamp-tail' | 'lamp-off' | 'tyre';

function slotOf(material: string, mesh: string): Slot | null {
  if (/Numberplate|Carbadge|Badges/i.test(material + mesh)) return null;
  if (/Interior|Steering/i.test(mesh)) return null;
  if (/bodymat/i.test(material)) return 'paint';
  if (/UCB_BOTTOM/.test(material)) return 'trim';
  if (/Transperent/.test(material)) return 'glass';
  if (/UCB_Lights_and_Glass/.test(material)) {
    if (/Headlights/i.test(mesh)) return 'lamp-head';
    if (/Brakelights/i.test(mesh)) return 'lamp-tail';
    return 'lamp-off';
  }
  if (/Tire/.test(material)) return 'tyre';
  throw new Error(`Unclassified material ${material} on ${mesh}`);
}

/*
 * The shut lines, read off the source's own modelled grooves, as (z, y)
 * outlines on the car's side, in metres. A triangle whose middle is inside
 * one belongs to that door. Measured from wireframe plots of the baked shell
 * (`docs/screens/vehicles/hero-car-cuts.png`).
 */
const FRONT_DOOR: readonly Pair[] = [
  [0.655, 0.305],
  [0.685, 0.45],
  [0.7, 0.62],
  [0.7, 0.93],
  [0.64, 1.07],
  [0.4, 1.212],
  [0.2, 1.298],
  [0.1, 1.322],
  [-0.1, 1.342],
  [-0.33, 1.348],
  [-0.296, 0.305],
];
const REAR_DOOR: readonly Pair[] = [
  [-0.296, 0.305],
  [-0.33, 1.348],
  [-0.8, 1.348],
  [-1.25, 1.33],
  [-1.29, 1.31],
  [-1.3, 1.25],
  [-1.29, 1.15],
  [-1.27, 1.05],
  [-1.24, 0.95],
  [-1.22, 0.84],
  [-1.19, 0.765],
  [-1.15, 0.722],
  [-1.07, 0.662],
  [-0.98, 0.582],
  [-0.93, 0.5],
  [-0.89, 0.4],
  [-0.875, 0.305],
];
/** Only the side of the car is cut: anything nearer the middle stays. */
const SIDE_FROM_X = 0.42;

function inside(outline: readonly Pair[], z: number, y: number): boolean {
  let hit = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i, i += 1) {
    const [zi, yi] = outline[i] ?? [0, 0];
    const [zj, yj] = outline[j] ?? [0, 0];
    if (yi > y !== yj > y && z < ((zj - zi) * (y - yi)) / (yj - yi) + zi) hit = !hit;
  }
  return hit;
}

/**
 * The maker's name, modelled in chrome letters on the grille (not a badge
 * mesh, so the name filter misses it): small triangles on the chrome strip
 * of the trim texture, right of centre. No make ever ships.
 */
function isGrilleBadge(x: number, y: number, z: number, u: number, v: number): boolean {
  return (
    x > 0.17 && x < 0.3 && y > 0.595 && y < 0.64 && z > 1.84 && u < 0.2 && v > 0.24 && v < 0.34
  );
}

type Group = 'body' | 'door.fl' | 'door.fr' | 'door.rl' | 'door.rr';

/** Which part a triangle belongs to. Left is +X: the driver's side. */
function groupOf(x: number, y: number, z: number): Group {
  if (Math.abs(x) < SIDE_FROM_X) return 'body';
  const side = x > 0 ? 'l' : 'r';
  if (inside(FRONT_DOOR, z, y)) return `door.f${side}`;
  if (inside(REAR_DOOR, z, y)) return `door.r${side}`;
  return 'body';
}

interface Piece {
  readonly slot: Slot;
  readonly mesh: string;
  readonly prim: Primitive;
}

function positionsOf(prim: Primitive): Float32Array {
  const position = prim.getAttribute('POSITION');
  return position === null ? new Float32Array() : (position.getArray() as Float32Array);
}

function boundsOf(prims: readonly Primitive[]): { min: Vec3; max: Vec3 } {
  const min: Vec3 = [Infinity, Infinity, Infinity];
  const max: Vec3 = [-Infinity, -Infinity, -Infinity];
  for (const prim of prims) {
    const p = positionsOf(prim);
    for (let i = 0; i < p.length; i += 3) {
      for (let k = 0; k < 3; k += 1) {
        const v = p[i + k] ?? 0;
        min[k] = Math.min(min[k] ?? v, v);
        max[k] = Math.max(max[k] ?? v, v);
      }
    }
  }
  return { min, max };
}

/** A column-major 4x4: rotate about Y by `angle`, then translate. */
function yawThenMove(angle: number, move: Vec3): mat4 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, move[0], move[1], move[2], 1];
}

/** Every kept primitive, baked into one frame: nose +Z, centred, on the ground. */
function bake(doc: Document): Piece[] {
  const root = doc.getRoot();
  const scene = root.getDefaultScene() ?? root.listScenes()[0];
  if (scene === undefined) throw new Error('no scene');
  const nodes: Node[] = [];
  scene.traverse((node) => {
    if (node.getMesh() !== null) nodes.push(node);
  });
  const pieces: Piece[] = [];
  for (const node of nodes) {
    const mesh = node.getMesh();
    if (mesh === null) continue;
    const world = node.getWorldMatrix();
    for (const prim of mesh.listPrimitives()) {
      const slot = slotOf(prim.getMaterial()?.getName() ?? '', mesh.getName());
      if (slot === null) continue;
      /* Own copies of the vertex data: the four wheels share one buffer in the source. */
      const copy = prim.clone();
      for (const semantic of copy.listSemantics()) {
        const accessor = copy.getAttribute(semantic);
        if (accessor !== null) copy.setAttribute(semantic, accessor.clone());
      }
      const indices = copy.getIndices();
      if (indices !== null) copy.setIndices(indices.clone());
      transformPrimitive(copy, world);
      pieces.push({ slot, mesh: mesh.getName(), prim: copy });
    }
  }
  const all = pieces.map((p) => p.prim);
  const box = boundsOf(all);
  const centre: Vec3 = [(box.min[0] + box.max[0]) / 2, 0, (box.min[2] + box.max[2]) / 2];
  const lamp = boundsOf(pieces.filter((p) => p.slot === 'lamp-head').map((p) => p.prim));
  const lampAt: Vec3 = [(lamp.min[0] + lamp.max[0]) / 2, 0, (lamp.min[2] + lamp.max[2]) / 2];
  const alongX = box.max[0] - box.min[0] > box.max[2] - box.min[2];
  const sign = alongX ? Math.sign(lampAt[0] - centre[0]) : Math.sign(lampAt[2] - centre[2]);
  const yaw = alongX ? (sign > 0 ? -Math.PI / 2 : Math.PI / 2) : sign > 0 ? 0 : Math.PI;
  for (const prim of all) {
    transformPrimitive(prim, yawThenMove(0, [-centre[0], -box.min[1], -centre[2]]));
    transformPrimitive(prim, yawThenMove(yaw, [0, 0, 0]));
  }
  return pieces;
}

/** Triangles of one primitive, de-indexed, with what each vertex carries. */
interface Soup {
  position: number[];
  normal: number[];
  uv: number[];
}

function emptySoup(): Soup {
  return { position: [], normal: [], uv: [] };
}

function appendTriangles(
  prim: Primitive,
  pick: (cx: number, cy: number, cz: number, cu: number, cv: number) => Soup | null,
): void {
  const p = positionsOf(prim);
  const n = (prim.getAttribute('NORMAL')?.getArray() ?? null) as Float32Array | null;
  const t = (prim.getAttribute('TEXCOORD_0')?.getArray() ?? null) as Float32Array | null;
  const index = prim.getIndices()?.getArray() ?? null;
  const count = index === null ? p.length / 3 : index.length;
  for (let f = 0; f < count; f += 3) {
    const v = [0, 1, 2].map((k) => (index === null ? f + k : (index[f + k] ?? 0)));
    let cx = 0;
    let cy = 0;
    let cz = 0;
    let cu = 0;
    let cv = 0;
    for (const i of v) {
      cx += (p[i * 3] ?? 0) / 3;
      cy += (p[i * 3 + 1] ?? 0) / 3;
      cz += (p[i * 3 + 2] ?? 0) / 3;
      cu += (t?.[i * 2] ?? 0) / 3;
      cv += (t?.[i * 2 + 1] ?? 0) / 3;
    }
    const soup = pick(cx, cy, cz, cu, cv);
    if (soup === null) continue;
    for (const i of v) {
      soup.position.push(p[i * 3] ?? 0, p[i * 3 + 1] ?? 0, p[i * 3 + 2] ?? 0);
      soup.normal.push(n?.[i * 3] ?? 0, n?.[i * 3 + 1] ?? 1, n?.[i * 3 + 2] ?? 0);
      soup.uv.push(t?.[i * 2] ?? 0, t?.[i * 2 + 1] ?? 0);
    }
  }
}

/** One corner of a triangle: where it is, which way it faces, what it shows. */
interface Corner {
  readonly p: Vec3;
  readonly n: Vec3;
  readonly t: readonly [number, number];
}

function midway(a: Corner, b: Corner): Corner {
  const n: Vec3 = [(a.n[0] + b.n[0]) / 2, (a.n[1] + b.n[1]) / 2, (a.n[2] + b.n[2]) / 2];
  const length = Math.hypot(n[0], n[1], n[2]) || 1;
  return {
    p: [(a.p[0] + b.p[0]) / 2, (a.p[1] + b.p[1]) / 2, (a.p[2] + b.p[2]) / 2],
    n: [n[0] / length, n[1] / length, n[2] / length],
    t: [(a.t[0] + b.t[0]) / 2, (a.t[1] + b.t[1]) / 2],
  };
}

/** Halvings a triangle across a shut line may take: its jag is under 1/16 of its size. */
const CUT_DEPTH = 4;

/**
 * A triangle given to the part its corners are in. One that straddles a
 * shut line is cut in four and each quarter asked again, down to a few
 * millimetres, so an opened door takes a clean edge with it rather than
 * the long sill triangle whose middle happened to be inside its outline
 * (which swung out as a spike and left a hole in the body behind it).
 */
function splitAcross(
  corners: readonly [Corner, Corner, Corner],
  depth: number,
  soupOf: (group: Group) => Soup,
): void {
  const groups = corners.map((c) => groupOf(c.p[0], c.p[1], c.p[2]));
  const [a, b, c] = corners;
  const cx = (a.p[0] + b.p[0] + c.p[0]) / 3;
  const cy = (a.p[1] + b.p[1] + c.p[1]) / 3;
  const cz = (a.p[2] + b.p[2] + c.p[2]) / 3;
  const middle = groupOf(cx, cy, cz);
  const agreed = groups.every((g) => g === middle);
  if (agreed || depth <= 0) {
    const soup = soupOf(middle);
    for (const corner of corners) {
      soup.position.push(...corner.p);
      soup.normal.push(...corner.n);
      soup.uv.push(...corner.t);
    }
    return;
  }
  const ab = midway(a, b);
  const bc = midway(b, c);
  const ca = midway(c, a);
  splitAcross([a, ab, ca], depth - 1, soupOf);
  splitAcross([ab, b, bc], depth - 1, soupOf);
  splitAcross([ca, bc, c], depth - 1, soupOf);
  splitAcross([ab, bc, ca], depth - 1, soupOf);
}

/** Every triangle of a primitive, shared out between the body and the doors. */
function appendSplit(
  prim: Primitive,
  keep: (x: number, y: number, z: number, u: number, v: number) => boolean,
  soupOf: (group: Group) => Soup,
): void {
  const p = positionsOf(prim);
  const n = (prim.getAttribute('NORMAL')?.getArray() ?? null) as Float32Array | null;
  const t = (prim.getAttribute('TEXCOORD_0')?.getArray() ?? null) as Float32Array | null;
  const index = prim.getIndices()?.getArray() ?? null;
  const count = index === null ? p.length / 3 : index.length;
  const corner = (i: number): Corner => ({
    p: [p[i * 3] ?? 0, p[i * 3 + 1] ?? 0, p[i * 3 + 2] ?? 0],
    n: [n?.[i * 3] ?? 0, n?.[i * 3 + 1] ?? 1, n?.[i * 3 + 2] ?? 0],
    t: [t?.[i * 2] ?? 0, t?.[i * 2 + 1] ?? 0],
  });
  for (let f = 0; f < count; f += 3) {
    const v = [0, 1, 2].map((k) => (index === null ? f + k : (index[f + k] ?? 0)));
    const corners = [corner(v[0] ?? 0), corner(v[1] ?? 0), corner(v[2] ?? 0)] as const;
    const mean = (k: 0 | 1 | 2): number => corners.reduce((sum, c) => sum + c.p[k], 0) / 3;
    const u = corners.reduce((sum, c) => sum + c.t[0], 0) / 3;
    const w = corners.reduce((sum, c) => sum + c.t[1], 0) / 3;
    if (!keep(mean(0), mean(1), mean(2), u, w)) continue;
    splitAcross(corners, CUT_DEPTH, soupOf);
  }
}

/** The out file's material for a slot, carrying the source's texture where it has one. */
function materialFor(doc: Document, slot: Slot, from: Material | null): Material {
  const made = doc.createMaterial(slot);
  const base = from?.getBaseColorTexture() ?? null;
  const rough = from?.getMetallicRoughnessTexture() ?? null;
  switch (slot) {
    case 'paint':
      made.setBaseColorFactor([1, 1, 1, 1]).setMetallicFactor(0.4).setRoughnessFactor(0.35);
      break;
    case 'glass':
      if (base !== null) made.setBaseColorTexture(base);
      made.setAlphaMode('BLEND').setBaseColorFactor([1, 1, 1, 0.5]).setRoughnessFactor(0.04);
      made.setMetallicFactor(0).setDoubleSided(true);
      break;
    case 'trim':
    case 'tyre':
      if (base !== null) made.setBaseColorTexture(base);
      if (rough !== null) made.setMetallicRoughnessTexture(rough);
      made.setMetallicFactor(slot === 'tyre' ? 1 : 0).setRoughnessFactor(1);
      break;
    default:
      if (base !== null) made.setBaseColorTexture(base);
      made.setMetallicFactor(0).setRoughnessFactor(0.1);
      if (slot !== 'lamp-off' && base !== null) {
        made.setEmissiveTexture(base).setEmissiveFactor([1, 1, 1]);
      }
  }
  return made;
}

async function main(): Promise<void> {
  const [rawDir, outPath] = process.argv.slice(2);
  if (rawDir === undefined || outPath === undefined) {
    throw new Error('usage: refine-hero-car.ts <raw dir> <out.glb>');
  }
  const io = await gltfIO();
  const source = await io.read(`${rawDir}/scene.gltf`);
  const pieces = bake(source);

  /* Parts by group and slot. The wheel is one, recentred on its axle. */
  const soups = new Map<string, { group: Group | 'wheel'; slot: Slot; soup: Soup }>();
  const sourceMaterial = new Map<Slot, Material | null>();
  const soupFor = (group: Group | 'wheel', slot: Slot): Soup => {
    /* Underscores, not dots: three's loader strips dots from node names. */
    const key = `${group}.${slot}`.replace(/\./g, '_');
    const found = soups.get(key);
    if (found !== undefined) return found.soup;
    const made = { group, slot, soup: emptySoup() };
    soups.set(key, made);
    return made.soup;
  };
  const wheels: { name: string; centre: Vec3 }[] = [];
  for (const piece of pieces) {
    if (!sourceMaterial.has(piece.slot)) sourceMaterial.set(piece.slot, piece.prim.getMaterial());
    if (piece.slot === 'tyre') {
      const b = boundsOf([piece.prim]);
      const centre: Vec3 = [
        (b.min[0] + b.max[0]) / 2,
        (b.min[1] + b.max[1]) / 2,
        (b.min[2] + b.max[2]) / 2,
      ];
      wheels.push({ name: piece.mesh, centre });
      /* Keep the front left: it faces out on +X. The client mirrors it. */
      if (!/WheelStock_FL/.test(piece.mesh)) continue;
      transformPrimitive(piece.prim, yawThenMove(0, [-centre[0], -centre[1], -centre[2]]));
      appendTriangles(piece.prim, () => soupFor('wheel', 'tyre'));
      continue;
    }
    appendSplit(
      piece.prim,
      (x, y, z, u, v) => !(piece.slot === 'trim' && isGrilleBadge(x, y, z, u, v)),
      (group) => soupFor(group, piece.slot),
    );
  }

  /* A fresh document holding only the refined parts. */
  const doc = new Document();
  const buffer = doc.createBuffer();
  const materials = new Map<Slot, Material>();
  const scene = doc.createScene('hero-car');
  /* Textures copied by URI from the source document, so the materials can carry them. */
  const textureCopies = new Map<object, ReturnType<Document['createTexture']>>();
  const copyTexture = (from: Material | null): Material | null => {
    if (from === null) return null;
    for (const [get, set] of [
      [() => from.getBaseColorTexture(), 'base'],
      [() => from.getMetallicRoughnessTexture(), 'rough'],
    ] as const) {
      const texture = get();
      if (texture === null || textureCopies.has(texture)) continue;
      const image = texture.getImage();
      if (image === null) continue;
      textureCopies.set(
        texture,
        doc
          .createTexture(`${set}-${texture.getName()}`)
          .setImage(image)
          .setMimeType(texture.getMimeType()),
      );
    }
    return from;
  };
  for (const [slot, from] of sourceMaterial) {
    copyTexture(from);
    const made = materialFor(doc, slot, null);
    const base = from?.getBaseColorTexture() ?? null;
    const rough = from?.getMetallicRoughnessTexture() ?? null;
    if (base !== null && slot !== 'paint') {
      const copy = textureCopies.get(base);
      if (copy !== undefined) made.setBaseColorTexture(copy);
      if (copy !== undefined && (slot === 'lamp-head' || slot === 'lamp-tail')) {
        made.setEmissiveTexture(copy).setEmissiveFactor([1, 1, 1]);
      }
    }
    if (rough !== null && (slot === 'trim' || slot === 'tyre')) {
      const copy = textureCopies.get(rough);
      if (copy !== undefined) made.setMetallicRoughnessTexture(copy);
    }
    materials.set(slot, made);
  }
  const counts: Record<string, number> = {};
  for (const [key, { slot, soup }] of soups) {
    if (soup.position.length === 0) continue;
    const prim = doc
      .createPrimitive()
      .setAttribute(
        'POSITION',
        doc
          .createAccessor()
          .setType('VEC3')
          .setArray(new Float32Array(soup.position))
          .setBuffer(buffer),
      )
      .setAttribute(
        'NORMAL',
        doc
          .createAccessor()
          .setType('VEC3')
          .setArray(new Float32Array(soup.normal))
          .setBuffer(buffer),
      )
      .setAttribute(
        'TEXCOORD_0',
        doc.createAccessor().setType('VEC2').setArray(new Float32Array(soup.uv)).setBuffer(buffer),
      );
    const material = materials.get(slot);
    if (material !== undefined) prim.setMaterial(material);
    const mesh = doc.createMesh(key).addPrimitive(prim);
    scene.addChild(doc.createNode(key).setMesh(mesh));
    counts[key] = soup.position.length / 9;
  }

  const front = wheels.filter((w) => w.centre[2] > 0);
  const rear = wheels.filter((w) => w.centre[2] < 0);
  const mean = (list: typeof wheels, k: 0 | 1 | 2): number =>
    list.reduce((sum, w) => sum + Math.abs(w.centre[k]), 0) / Math.max(1, list.length);
  const all = [...soups.values()].map((s) => s.soup.position);
  let minY = Infinity;
  let maxY = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  let maxX = 0;
  for (const list of all) {
    for (let i = 0; i < list.length; i += 3) {
      maxX = Math.max(maxX, Math.abs(list[i] ?? 0));
      minY = Math.min(minY, list[i + 1] ?? 0);
      maxY = Math.max(maxY, list[i + 1] ?? 0);
      minZ = Math.min(minZ, list[i + 2] ?? 0);
      maxZ = Math.max(maxZ, list[i + 2] ?? 0);
    }
  }
  scene.setExtras({
    source: 'ace11',
    size: { length: maxZ - minZ, width: maxX * 2, height: maxY },
    wheels: {
      frontZ: mean(front, 2),
      rearZ: -mean(rear, 2),
      trackHalf: mean(wheels, 0),
      radius: mean(wheels, 1),
    },
    /* Hinge lines: the door's front edge, low and high, on the left side. */
    hinges: {
      front: { z: 0.69, x: 0.84 },
      rear: { z: -0.3, x: 0.86 },
    },
    triangles: counts,
  });
  doc.getRoot().setDefaultScene(scene);
  await MeshoptEncoder.ready;
  await doc.transform(
    weld(),
    dedup(),
    prune(),
    textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 82 }),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
  );
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, await io.writeBinary(doc));
  console.log(JSON.stringify(scene.getExtras(), null, 1));
  console.log(`wrote ${outPath}`);
}

await main();
