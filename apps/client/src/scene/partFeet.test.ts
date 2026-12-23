import { describe, expect, it } from 'vitest';
import { SkinnedMesh } from 'three';
import { CHARACTERS, STAND_IN_MODEL } from '@roomate/content';
import { loadFile } from './clips/posedBody.testkit.ts';
import { mendWeights } from './tailWeights.ts';

const FOOT = /(?<!Up)(Leg|Foot|ToeBase|Toe_End)$/;

/** Faces with a corner on each lower leg that still have any size. */
function webOf(mesh: SkinnedMesh): number {
  const { index } = mesh.geometry;
  if (index === null) throw new Error('no index');
  const names = mesh.skeleton.bones.map((bone) => bone.name);
  const joints = mesh.geometry.getAttribute('skinIndex');
  const weights = mesh.geometry.getAttribute('skinWeight');
  const on = (vertex: number, side: string): boolean => {
    let sum = 0;
    for (let s = 0; s < 4; s += 1) {
      const name = names[joints.getComponent(vertex, s)] ?? '';
      if (name.includes(side) && FOOT.test(name)) sum += weights.getComponent(vertex, s);
    }
    return sum > 0.25;
  };
  let web = 0;
  for (let i = 0; i < index.count; i += 3) {
    const corners = [index.getX(i), index.getX(i + 1), index.getX(i + 2)];
    if (new Set(corners).size < 3) continue;
    if (corners.some((v) => on(v, 'Left')) && corners.some((v) => on(v, 'Right'))) web += 1;
  }
  return web;
}

/** Edges with skin on one side of them only, seams aside: the rims of holes. */
function rims(mesh: SkinnedMesh): number {
  const { index } = mesh.geometry;
  if (index === null) throw new Error('no index');
  const places = mesh.geometry.getAttribute('position');
  const place = (v: number): string =>
    [places.getX(v), places.getY(v), places.getZ(v)].map((n) => n.toFixed(4)).join();
  const edges = new Map<string, number>();
  for (let i = 0; i < index.count; i += 3) {
    const corners = [0, 1, 2].map((c) => place(index.getX(i + c)));
    if (new Set(corners).size < 3) continue;
    corners.forEach((from, c) => {
      const edge = `${from}|${corners[(c + 1) % 3] ?? ''}`;
      edges.set(edge, (edges.get(edge) ?? 0) + 1);
    });
  }
  return [...edges].filter(([edge, times]) => {
    const [from, to] = edge.split('|');
    return (edges.get(`${to ?? ''}|${from ?? ''}`) ?? 0) < times;
  }).length;
}

describe('his feet are two feet', () => {
  it('no raccoon has skin stretched from one foot to the other', async () => {
    const before: Record<string, number> = {};
    for (const character of CHARACTERS) {
      const { scene } = await loadFile(character.model ?? STAND_IN_MODEL);
      const meshes: SkinnedMesh[] = [];
      scene.traverse((node) => {
        if (node instanceof SkinnedMesh) meshes.push(node as SkinnedMesh);
      });
      before[character.id] = meshes.reduce((sum, mesh) => sum + webOf(mesh), 0);
      const holes = meshes.reduce((sum, mesh) => sum + rims(mesh), 0);
      mendWeights(scene);
      expect(
        meshes.reduce((sum, mesh) => sum + rims(mesh), 0),
        `${character.id} holes`,
      ).toBeLessThanOrEqual(holes);
      expect(
        meshes.reduce((sum, mesh) => sum + webOf(mesh), 0),
        character.id,
      ).toBe(0);
    }
    /* The two it was cut for really had one. */
    expect(before['boss']).toBeGreaterThan(10);
    expect(before['bosslady']).toBeGreaterThan(10);
  }, 60_000);
});
