import { describe, expect, it, vi } from 'vitest';
import {
  BoxGeometry,
  type Material,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Scene,
  type WebGLProgram,
  type WebGLRenderer,
} from 'three';
import { Only, splitView } from './firstView.ts';
import { keepShaders } from './keepShaders.ts';
import { restOfPlace } from './restOfPlace.ts';

function box(scene: Scene, z: number): Mesh {
  const mesh = new Mesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial());
  mesh.position.z = z;
  scene.add(mesh);
  return mesh;
}

/* A camera looks along -z. */
const camera = new PerspectiveCamera(50, 0.5, 0.1, 500);

describe('the first view', () => {
  it('is what is in the picture and what stands close behind the lens', () => {
    const scene = new Scene();
    const ahead = box(scene, -40);
    const behind = box(scene, 40);
    const atHisBack = box(scene, 4);
    const hidden = box(scene, -5);
    hidden.visible = false;
    const always = box(scene, 60);
    always.frustumCulled = false;
    const { first, rest } = splitView(scene, camera);
    expect(first).toEqual([ahead, atHisBack, always]);
    expect(rest).toEqual([behind, hidden]);
  });

  it('is walked without being moved out of the scene', () => {
    const scene = new Scene();
    const one = box(scene, 0);
    const seen: unknown[] = [];
    new Only([one]).traverse((object) => seen.push(object));
    expect(seen).toEqual([one]);
    expect(one.parent).toBe(scene);
  });
});

/** As much of a renderer as the work after the door touches. */
function card() {
  const programs = new Map<Material, { ready: boolean; getUniforms: () => void }>();
  const drawn: Material[] = [];
  const gl = {
    info: { programs: [], render: { frame: 0 } },
    properties: { get: (material: Material) => ({ currentProgram: programs.get(material) }) },
    renderBufferDirect: (...[, , , material]: Parameters<WebGLRenderer['renderBufferDirect']>) => {
      drawn.push(material);
    },
    compile: (only: Only) => {
      only.traverse((object) => {
        const program = { ready: false, getUniforms: vi.fn(), isReady: () => program.ready };
        programs.set((object as Mesh).material as Material, program);
      });
    },
  };
  return { gl: gl as unknown as WebGLRenderer, info: gl.info, programs, drawn };
}

describe('the rest of the place', () => {
  it('is not drawn until its shader is built, and holds up nothing else', () => {
    const { gl, info, programs, drawn } = card();
    const scene = new Scene();
    const late = box(scene, 40);
    const here = box(scene, -4);
    const material = late.material as Material;
    const work = restOfPlace(gl, scene, camera, [late], (ask) => {
      ask();
    });
    const draw = (mesh: Mesh): void => {
      gl.renderBufferDirect(
        camera,
        scene,
        mesh.geometry,
        mesh.material as Material,
        mesh,
        null as never,
      );
    };
    draw(late);
    draw(here);
    expect(drawn).toEqual([here.material]);

    const stepOn = (): boolean => {
      info.render.frame += 1;
      return work.step();
    };
    expect(stepOn()).toBe(false);
    expect(stepOn()).toBe(false);
    draw(late);
    expect(drawn).not.toContain(material);

    const program = programs.get(material);
    if (program !== undefined) program.ready = true;
    draw(late);
    expect(drawn).toContain(material);
    expect(stepOn()).toBe(true);
  });
});

it('keeps each shader once, so that leaving a place does not throw it away', () => {
  const program = { usedTimes: 1 } as WebGLProgram;
  const another = { usedTimes: 2 } as WebGLProgram;
  const programs = [program];
  const gl = { info: { programs } } as unknown as WebGLRenderer;
  keepShaders(gl);
  keepShaders(gl);
  programs.push(another);
  keepShaders(gl);
  expect([program.usedTimes, another.usedTimes]).toEqual([2, 3]);
});
