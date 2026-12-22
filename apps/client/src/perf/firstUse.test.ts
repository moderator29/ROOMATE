import { describe, expect, it } from 'vitest';
import {
  BufferGeometry,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  type WebGLRenderer,
} from 'three';
import { firstUse } from './firstUse.ts';

/** What three passes for a mesh drawn in one piece; its types leave it out. */
const WHOLE = null as unknown as Parameters<WebGLRenderer['renderBufferDirect']>[5];

function stage(shaders: number) {
  const camera = new PerspectiveCamera();
  const drawn: Mesh[] = [];
  const own = (...draw: Parameters<WebGLRenderer['renderBufferDirect']>): void => {
    drawn.push(draw[4] as Mesh);
  };
  const gl = {
    renderBufferDirect: own,
    properties: { get: () => ({}) },
  } as unknown as WebGLRenderer;
  const meshes = Array.from({ length: shaders }, () => {
    return new Mesh(new BufferGeometry(), new MeshBasicMaterial());
  });
  const scene = new Scene();
  /** One draw of everything; how many of the meshes were in it. */
  const draw = (seenBy = camera): number => {
    drawn.length = 0;
    for (const mesh of meshes)
      gl.renderBufferDirect(seenBy, scene, mesh.geometry, mesh.material, mesh, WHOLE);
    return drawn.length;
  };
  return { gl, camera, draw };
}

describe('using shaders for the first time', () => {
  it('lets a few more in each draw until the whole scene is drawn', () => {
    const { gl, camera, draw } = stage(7);
    const batches = firstUse(gl, camera);
    const seen: number[] = [];
    do {
      batches.nextBatch();
      seen.push(draw());
    } while (!batches.complete());
    expect(seen).toEqual([3, 6, 7]);
  });

  it('goes faster on a quick card and slower on a slow one, never stopping', () => {
    const { gl, camera, draw } = stage(20);
    const batches = firstUse(gl, camera);
    batches.nextBatch();
    draw();
    batches.took(1);
    batches.nextBatch();
    expect(draw()).toBe(3 + 6);
    for (let i = 0; i < 5; i += 1) batches.took(1000);
    batches.nextBatch();
    expect(draw()).toBe(3 + 6 + 1);
  });

  it('draws everything once it is over, whatever was left', () => {
    const { gl, camera, draw } = stage(9);
    const batches = firstUse(gl, camera);
    expect(draw()).toBe(0);
    batches.end();
    expect(draw()).toBe(9);
  });

  it('never leaves anything out of a shadow map or a mirror', () => {
    const { gl, camera, draw } = stage(9);
    firstUse(gl, camera).nextBatch();
    expect(draw(new PerspectiveCamera())).toBe(9);
  });
});
