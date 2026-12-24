/**
 * The real shape of a piece of furniture, read without a renderer, for tests
 * that ask where its cushion is: the approved model fitted to the object's
 * box the way `FurnitureModel.tsx` fits it, or the code-built parts the
 * prop registry draws. Heights are metres off the object's own floor, in the
 * room's axes.
 */

import { resolve } from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { Box3, Matrix4, Vector3 } from 'three';
import {
  furnitureModelFor,
  furnitureModelUrl,
  onSeatLine,
  seatLine,
  type FurnitureModel,
  type InteriorObjectDef,
} from '@roomate/content';
import { EVERY_BUILDER as BUILDERS } from './everyBuilder.testkit.ts';
import { composeMatrix, geometryFor } from './shapes.tsx';

const PUBLIC = resolve(import.meta.dirname, '../../../public');
const DEG = Math.PI / 180;

/** Corners in threes, in the room's axes. */
type Triangles = readonly Vector3[];

const models = new Map<string, Promise<Triangles>>();

async function readModel(asset: string): Promise<Triangles> {
  await MeshoptDecoder.ready;
  const io = new NodeIO()
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const doc = await io.read(resolve(PUBLIC, furnitureModelUrl(asset).replace(/^\//, '')));
  const out: Vector3[] = [];
  const corner: number[] = [];
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (mesh === null) continue;
    const world = new Matrix4().fromArray(node.getWorldMatrix());
    for (const prim of mesh.listPrimitives()) {
      const position = prim.getAttribute('POSITION');
      if (position === null) continue;
      const index = prim.getIndices();
      const count = index?.getCount() ?? position.getCount();
      for (let i = 0; i < count; i += 1) {
        position.getElement(index?.getScalar(i) ?? i, corner);
        out.push(new Vector3().fromArray(corner).applyMatrix4(world));
      }
    }
  }
  return out;
}

function fitModel(source: Triangles, model: FurnitureModel, object: InteriorObjectDef): Triangles {
  const turned = source.map((v) =>
    v.clone().applyAxisAngle(new Vector3(0, 1, 0), model.turn * DEG),
  );
  const box = new Box3().setFromPoints(turned);
  const size = box.getSize(new Vector3());
  const centre = box.getCenter(new Vector3());
  const tall = model.stands ?? object.height;
  const scale =
    model.fit === 'box'
      ? new Vector3(object.width / size.x, tall / size.y, object.depth / size.z)
      : new Vector3().setScalar(tall / size.y);
  const line = seatLine(object, model);
  const up = (y: number): number =>
    line === null ? y - box.min.y : onSeatLine((y - box.min.y) / size.y, line) * size.y;
  return turned.map(
    (v) => new Vector3((v.x - centre.x) * scale.x, up(v.y) * scale.y, (v.z - centre.z) * scale.z),
  );
}

function builtParts(object: InteriorObjectDef): Triangles {
  const out: Vector3[] = [];
  for (const part of BUILDERS[object.kind](object)) {
    if (part.surface === 'soft' || part.surface === 'pool') continue;
    const geometry = geometryFor(part.shape).toNonIndexed();
    const matrix = composeMatrix(part.at, part.turn ?? [0, 0, 0], part.scale ?? [1, 1, 1]);
    const position = geometry.getAttribute('position');
    for (let i = 0; i < position.count; i += 1) {
      out.push(new Vector3().fromBufferAttribute(position, i).applyMatrix4(matrix));
    }
  }
  return out;
}

export interface SeatGeometry {
  /** The highest surface at a spot in the room that is no higher than `below`, or null. */
  topAt(x: number, z: number, below: number): number | null;
  /** The highest thing drawn at a spot, off a map of the whole piece made once: quick to ask often. */
  roofAt(x: number, z: number): number | null;
}

/** How fine the map behind `roofAt` is, metres. */
const ROOF_CELL_M = 0.01;

/** The highest drawn surface in every cell of the piece, by cell. */
function roofOf(tris: Triangles): ReadonlyMap<string, number> {
  const roof = new Map<string, number>();
  for (let i = 0; i + 2 < tris.length; i += 3) {
    const a = tris[i];
    const b = tris[i + 1];
    const c = tris[i + 2];
    if (a === undefined || b === undefined || c === undefined) continue;
    const area = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
    if (Math.abs(area) < 1e-10) continue;
    const cells = (pick: (v: Vector3) => number): readonly [number, number] => {
      const all = [pick(a), pick(b), pick(c)].map((v) => v / ROOF_CELL_M);
      return [Math.ceil(Math.min(...all)), Math.floor(Math.max(...all))];
    };
    const [x0, x1] = cells(({ x }) => x);
    const [z0, z1] = cells(({ z }) => z);
    for (let col = x0; col <= x1; col += 1) {
      for (let row = z0; row <= z1; row += 1) {
        const x = col * ROOF_CELL_M;
        const z = row * ROOF_CELL_M;
        const u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / area;
        const v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / area;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const y = u * a.y + v * b.y + (1 - u - v) * c.y;
        const key = `${String(col)},${String(row)}`;
        if (y > (roof.get(key) ?? -Infinity)) roof.set(key, y);
      }
    }
  }
  return roof;
}

/** One placed object's drawn triangles, ready to be asked how high they are. */
export async function seatGeometry(object: InteriorObjectDef): Promise<SeatGeometry> {
  const model = furnitureModelFor(object);
  let local: Triangles;
  if (model === undefined) local = builtParts(object);
  else {
    const read = models.get(model.asset) ?? readModel(model.asset);
    models.set(model.asset, read);
    local = fitModel(await read, model, object);
  }
  const turn = new Matrix4()
    .makeRotationY(object.rotation * DEG)
    .setPosition(object.x, 0, object.z);
  const tris = local.map((v) => v.clone().applyMatrix4(turn));
  let roof: ReadonlyMap<string, number> | undefined;
  return {
    roofAt(x, z) {
      roof ??= roofOf(tris);
      const cell = (v: number): string => String(Math.round(v / ROOF_CELL_M));
      return roof.get(`${cell(x)},${cell(z)}`) ?? null;
    },
    topAt(x, z, below) {
      let top: number | null = null;
      for (let i = 0; i + 2 < tris.length; i += 3) {
        const a = tris[i];
        const b = tris[i + 1];
        const c = tris[i + 2];
        if (a === undefined || b === undefined || c === undefined) continue;
        const area = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z);
        if (Math.abs(area) < 1e-10) continue;
        const u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / area;
        const v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / area;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const y = u * a.y + v * b.y + (1 - u - v) * c.y;
        if (y <= below && (top === null || y > top)) top = y;
      }
      return top;
    },
  };
}
