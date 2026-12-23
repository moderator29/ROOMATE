import {
  Color,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Vector3,
} from 'three';
import { describe, expect, it } from 'vitest';
import { InViewInstances } from './inViewInstances.ts';

/** Quads down the z axis, one every ten metres from -50 to 50, each with its own number and shade. */
function row(): InstancedMesh {
  const quad = new PlaneGeometry(1, 1);
  quad.setAttribute('number', new InstancedBufferAttribute(new Float32Array(11), 1));
  const mesh = new InstancedMesh(quad, new MeshBasicMaterial(), 11);
  for (let i = 0; i < 11; i += 1) {
    mesh.setMatrixAt(i, new Matrix4().makeTranslation(0, 0, i * 10 - 50));
    mesh.setColorAt(i, new Color(i / 16, 0, 0));
    quad.getAttribute('number').setX(i, i);
  }
  return mesh;
}

function facing(z: number): PerspectiveCamera {
  const camera = new PerspectiveCamera(40, 0.46, 0.1, 900);
  camera.lookAt(new Vector3(0, 0, z));
  camera.updateMatrixWorld();
  return camera;
}

const shown = ({ mesh }: InViewInstances): number[] => {
  const at = new Matrix4();
  return Array.from({ length: mesh.count }, (_, i) => {
    mesh.getMatrixAt(i, at);
    return at.elements[14];
  });
};

describe('the copies in view', () => {
  it('are the only ones drawn, each with its own number and shade', () => {
    const view = new InViewInstances(row());
    view.look(facing(-1));
    /* The one at his feet is inside the edge kept round the frame. */
    expect(shown(view)).toEqual([-50, -40, -30, -20, -10, 0]);
    view.look(facing(1));
    expect(shown(view)).toEqual([0, 10, 20, 30, 40, 50]);
    const number = view.mesh.geometry.getAttribute('number');
    expect([0, 1, 2, 3, 4, 5].map((i) => number.getX(i))).toEqual([5, 6, 7, 8, 9, 10]);
    const shade = new Color();
    view.mesh.getColorAt(5, shade);
    expect(shade.r).toBeCloseTo(10 / 16, 6);
  });

  it('leave out an empty slot, scaled to nothing', () => {
    const all = row();
    const view = new InViewInstances(all);
    all.setMatrixAt(8, new Matrix4().makeScale(0, 0, 0));
    all.instanceMatrix.needsUpdate = true;
    view.look(facing(1));
    expect(shown(view)).toEqual([0, 10, 20, 40, 50]);
  });

  it('follow what their owner writes, and send nothing while nothing changes', () => {
    const all = row();
    const view = new InViewInstances(all);
    const camera = facing(1);
    view.look(camera);
    const sent = view.mesh.instanceMatrix.version;
    view.look(camera);
    expect(view.mesh.instanceMatrix.version).toBe(sent);
    all.setMatrixAt(7, new Matrix4().makeTranslation(0, 1, 21));
    all.instanceMatrix.needsUpdate = true;
    view.look(camera);
    expect(shown(view)).toEqual([0, 10, 21, 30, 40, 50]);
  });

  it('are none when none are, and the call is saved too', () => {
    const all = row();
    const view = new InViewInstances(all);
    all.count = 4;
    view.look(facing(1));
    expect(view.mesh.visible).toBe(false);
    view.look(facing(-1));
    expect(view.mesh.visible).toBe(true);
  });
});
