import { describe, expect, it } from 'vitest';
import { BoxGeometry, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene, Vector3 } from 'three';
import { CLOSE, blockedRays, clearSide, closeLens, type FaceSpot } from './closeLens.ts';

/** A speaker at the origin, facing +z. */
const SPEAKER: FaceSpot = { x: 0, y: 0, z: 0, facing: 0 };
const camera = new PerspectiveCamera();

function box(at: Vector3, size: readonly [number, number, number]): Mesh {
  const mesh = new Mesh(new BoxGeometry(...size), new MeshBasicMaterial());
  mesh.position.copy(at);
  mesh.updateMatrixWorld();
  return mesh;
}

/** A body standing a third of the way from the speaker's face to the lens on side `side`. */
function bodyInFront(side: number): Mesh {
  const lens = closeLens(SPEAKER, side, CLOSE.fromM, new Vector3());
  const at = lens.clone().multiplyScalar(0.55);
  return box(new Vector3(at.x, 0.6, at.z), [0.5, 1.4, 0.5]);
}

describe('a close-up lens', () => {
  it('takes the asked side when the frame is clear', () => {
    const scene = new Scene();
    scene.add(box(new Vector3(0, 0.6, 0), [0.4, 1.2, 0.4]));
    scene.updateMatrixWorld();
    expect(clearSide(scene, camera, SPEAKER, 1)).toBe(1);
  });

  it('never counts the speaker’s own body as in the way', () => {
    const scene = new Scene();
    scene.add(box(new Vector3(0, 0.6, 0), [0.6, 1.4, 0.6]));
    scene.updateMatrixWorld();
    const lens = closeLens(SPEAKER, 1, CLOSE.fromM, new Vector3());
    expect(blockedRays(scene, camera, SPEAKER, lens)).toBe(0);
  });

  it('sees a neighbour at the edge of the frame, not only on the line to the eyes', () => {
    const scene = new Scene();
    const lens = closeLens(SPEAKER, 1, CLOSE.fromM, new Vector3());
    const forward = lens.clone().negate().normalize();
    const right = new Vector3(0, 1, 0).cross(forward).normalize();
    /* Off the centre line, inside the frame's left edge, halfway to the lens. */
    const at = lens.clone().multiplyScalar(0.5).addScaledVector(right, -0.2);
    scene.add(box(new Vector3(at.x, 0.8, at.z), [0.12, 0.6, 0.12]));
    scene.updateMatrixWorld();
    expect(blockedRays(scene, camera, SPEAKER, lens)).toBeGreaterThan(0);
  });

  it('swings to the other side when a raccoon stands in front of the first', () => {
    const scene = new Scene();
    scene.add(bodyInFront(1));
    scene.updateMatrixWorld();
    const side = clearSide(scene, camera, SPEAKER, 1);
    expect(side).not.toBeNull();
    expect(side).not.toBe(1);
  });

  it('sees a counter the lens is standing inside', () => {
    const scene = new Scene();
    const lens = closeLens(SPEAKER, 1, CLOSE.fromM, new Vector3());
    scene.add(box(lens, [1, 1, 1]));
    scene.updateMatrixWorld();
    expect(blockedRays(scene, camera, SPEAKER, lens)).toBeGreaterThan(1);
  });

  it('gives up the close-up when the speaker is walled in on every side', () => {
    const scene = new Scene();
    scene.add(box(new Vector3(0, 0.8, 1.0), [6, 3, 0.2]));
    scene.updateMatrixWorld();
    expect(clearSide(scene, camera, SPEAKER, 1)).toBeNull();
  });
});
