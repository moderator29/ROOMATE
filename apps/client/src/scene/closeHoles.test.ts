import { describe, expect, it } from 'vitest';
import { CHARACTERS } from '@roomate/content';
import { FrontSide, Mesh, MeshBasicMaterial, Raycaster, SkinnedMesh, Vector3 } from 'three';
import { loadFile } from './clips/posedBody.testkit.ts';
import { closeHoles } from './closeHoles.ts';

const DOWN = new Vector3(0, -1, 0);
const BODIES = CHARACTERS.flatMap(({ id, model }) => (model === null ? [] : [{ id, model }]));

async function skinOf(model: string): Promise<SkinnedMesh> {
  const { scene } = await loadFile(model);
  let body: SkinnedMesh | null = null;
  scene.traverse((node) => {
    if (node instanceof SkinnedMesh) body ??= node as SkinnedMesh;
  });
  if (body === null) throw new Error(`${model} has no body`);
  return body;
}

/** The spots over the middle of his head where one looks down past his crown into him. */
function gaps({ geometry }: SkinnedMesh): number {
  const skin = new Mesh(geometry, new MeshBasicMaterial({ side: FrontSide }));
  let through = 0;
  for (let x = -0.08; x <= 0.12; x += 0.01)
    for (let z = 0.26; z <= 0.44; z += 0.01) {
      const [hit] = new Raycaster(new Vector3(x, 3, z), DOWN).intersectObject(skin);
      if (hit === undefined || hit.point.y < 0.75) through += 1;
    }
  return through;
}

describe('the Freeloader’s crown', () => {
  it('has no hole in it to look into his head by', async () => {
    const model = BODIES.find(({ id }) => id === 'freeloader')?.model ?? '';
    const body = await skinOf(model);
    expect(gaps(body), 'as his file came').toBeGreaterThan(5);
    closeHoles(body.geometry);
    expect(gaps(body)).toBe(0);
  });

  it('is closed without moving or adding a point of anybody', async () => {
    for (const { id, model } of BODIES) {
      const { geometry } = await skinOf(model);
      const before = Float32Array.from(geometry.getAttribute('position').array);
      const drawn = geometry.getIndex()?.count ?? 0;
      closeHoles(geometry);
      expect(Float32Array.from(geometry.getAttribute('position').array), id).toEqual(before);
      const more = (geometry.getIndex()?.count ?? 0) - drawn;
      if (id === 'freeloader') expect(more).toBeGreaterThan(0);
      else expect(more, id).toBe(0);
    }
  }, 60_000);
});
