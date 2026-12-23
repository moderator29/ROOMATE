import { afterEach, describe, expect, it } from 'vitest';
import {
  BoxGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshDepthMaterial,
  Scene,
} from 'three';
import {
  casterSignature,
  casterVersion,
  castersIn,
  oneOfEachShadow,
  stillCaster,
} from './stillCasters.ts';

const releases: ((() => void) | undefined)[] = [];
const cast = (mesh: Mesh): Mesh => {
  mesh.castShadow = true;
  releases.push(stillCaster(mesh));
  return mesh;
};
const box = (): Mesh => new Mesh(new BoxGeometry(), new MeshBasicMaterial());

afterEach(() => {
  for (const release of releases.splice(0)) release?.();
});

describe('still casters', () => {
  it('lists only what stands in the scene asked about', () => {
    const [here, there] = [new Scene(), new Scene()];
    const group = new Group();
    here.add(group);
    const mine = cast(box());
    group.add(mine);
    there.add(cast(box()));
    expect(castersIn(here)).toEqual([mine]);
  });

  it('leaves a mesh that casts nothing alone', () => {
    const before = casterVersion();
    expect(stillCaster(box())).toBeUndefined();
    expect(casterVersion()).toBe(before);
  });

  it('gives a mesh its shadow back when it is let go', () => {
    const mesh = box();
    mesh.castShadow = true;
    const release = stillCaster(mesh);
    mesh.castShadow = false;
    release?.();
    expect(mesh.castShadow).toBe(true);
  });

  it('notices a hidden parent, a new shape and rewritten copies, and nothing else', () => {
    const scene = new Scene();
    const group = new Group();
    scene.add(group);
    const mesh = cast(box());
    const copies = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), 2);
    cast(copies);
    group.add(mesh, copies);
    const list = castersIn(scene);
    const seen = [casterSignature(list)];
    expect(casterSignature(list)).toBe(seen[0]);
    group.visible = false;
    seen.push(casterSignature(list));
    group.visible = true;
    mesh.geometry = new BoxGeometry(2, 2, 2);
    seen.push(casterSignature(list));
    copies.setMatrixAt(0, new Matrix4());
    copies.instanceMatrix.needsUpdate = true;
    seen.push(casterSignature(list));
    expect(new Set(seen).size).toBe(4);
  });

  it('picks one that can be seen of every kind with a shader of its own', () => {
    const [plain, twin, own, hidden] = [box(), box(), box(), box()];
    const many = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), 2);
    own.customDepthMaterial = new MeshDepthMaterial();
    hidden.customDepthMaterial = new MeshDepthMaterial();
    hidden.visible = false;
    expect(oneOfEachShadow([hidden, plain, twin, own, many])).toEqual([plain, own, many]);
  });
});
