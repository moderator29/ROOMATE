/**
 * The review ball: a 1 m sphere on a 3 m slab wearing one tiling material at
 * its real-world scale, written as a GLB the gallery tools can photograph.
 * Shared by the Poly Haven and ambientCG material packers.
 */

import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';

const SLAB = 3;

type Geometry = { position: number[]; normal: number[]; uv: number[]; index: number[] };

/** A UV sphere of radius 0.5 resting on y = 0; `tiles` is UV repeats per metre. */
function sphere(tiles: number): Geometry {
  const g: Geometry = { position: [], normal: [], uv: [], index: [] };
  const rings = 32;
  const segments = 64;
  for (let r = 0; r <= rings; r += 1) {
    const phi = (r / rings) * Math.PI;
    for (let s = 0; s <= segments; s += 1) {
      const theta = (s / segments) * Math.PI * 2;
      const x = Math.sin(phi) * Math.cos(theta);
      const y = Math.cos(phi);
      const z = Math.sin(phi) * Math.sin(theta);
      g.position.push(x * 0.5, y * 0.5 + 0.5, z * 0.5);
      g.normal.push(x, y, z);
      g.uv.push((s / segments) * Math.PI * tiles, (r / rings) * (Math.PI / 2) * tiles);
    }
  }
  const row = segments + 1;
  for (let r = 0; r < rings; r += 1) {
    for (let s = 0; s < segments; s += 1) {
      const a = r * row + s;
      g.index.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  }
  return g;
}

function slab(tiles: number): Geometry {
  const h = SLAB / 2;
  const t = SLAB * tiles;
  return {
    position: [-h, 0, -h, h, 0, -h, h, 0, h, -h, 0, h],
    normal: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
    uv: [0, 0, t, 0, t, t, 0, t],
    index: [0, 2, 1, 0, 3, 2],
  };
}

export type MaterialBall = {
  id: string;
  name: string;
  /** How many metres one repeat of the texture covers. */
  tileMetres: number;
  /** WebP images. `orm` is occlusion in red, roughness in green, metal in blue. */
  colour: Buffer;
  normal: Buffer;
  orm: Buffer;
  emission?: Buffer;
  facts: Record<string, unknown>;
};

/** Writes assets/gallery/candidates/<id>/<id>.glb and facts.json; returns the file's size. */
export async function writeMaterialBall(ball: MaterialBall): Promise<number> {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const texture = (name: string, image: Buffer) =>
    doc.createTexture(name).setImage(image).setMimeType('image/webp');
  const orm = texture(`${ball.id}_orm`, ball.orm);
  const material = doc
    .createMaterial(ball.name)
    .setBaseColorTexture(texture(`${ball.id}_colour`, ball.colour))
    .setNormalTexture(texture(`${ball.id}_normal`, ball.normal))
    .setOcclusionTexture(orm)
    .setMetallicRoughnessTexture(orm);
  if (ball.emission !== undefined) {
    material
      .setEmissiveTexture(texture(`${ball.id}_emission`, ball.emission))
      .setEmissiveFactor([1, 1, 1]);
  }

  const scene = doc.createScene(ball.id);
  let triangles = 0;
  for (const [name, g] of [
    ['slab', slab(1 / ball.tileMetres)],
    ['sphere', sphere(1 / ball.tileMetres)],
  ] as const) {
    const accessor = (type: 'VEC3' | 'VEC2', data: number[]) =>
      doc.createAccessor().setType(type).setArray(new Float32Array(data)).setBuffer(buffer);
    const primitive = doc
      .createPrimitive()
      .setAttribute('POSITION', accessor('VEC3', g.position))
      .setAttribute('NORMAL', accessor('VEC3', g.normal))
      .setAttribute('TEXCOORD_0', accessor('VEC2', g.uv))
      .setIndices(
        doc.createAccessor().setType('SCALAR').setArray(new Uint16Array(g.index)).setBuffer(buffer),
      )
      .setMaterial(material);
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(primitive)));
    triangles += g.index.length / 3;
  }

  const outDir = join('assets', 'gallery', 'candidates', ball.id);
  mkdirSync(outDir, { recursive: true });
  const file = join(outDir, `${ball.id}.glb`);
  writeFileSync(file, await new NodeIO().writeBinary(doc));
  const bytes = statSync(file).size;
  const facts = {
    id: ball.id,
    file,
    bytes,
    kind: 'material',
    tileMetres: ball.tileMetres,
    previewTriangles: triangles,
    ...ball.facts,
  };
  writeFileSync(join(outDir, 'facts.json'), `${JSON.stringify(facts, null, 2)}\n`);
  return bytes;
}
