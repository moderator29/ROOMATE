import { afterEach, describe, expect, it } from 'vitest';
import { MeshStandardMaterial, ShaderLib, type WebGLProgramParametersWithUniforms } from 'three';
import { createSpots, leaveSeat, pressSeat, pressedSpots, takeSeat } from './seatDent.ts';

const boss = createSpots(5);
const student = createSpots(5);

function compiled(material: MeshStandardMaterial): { vertex: string; fragment: string } {
  const shader = {
    uniforms: {},
    vertexShader: ShaderLib.standard.vertexShader,
    fragmentShader: ShaderLib.standard.fragmentShader,
  } as WebGLProgramParametersWithUniforms;
  /* The hook takes a renderer it never asks anything of. */
  material.onBeforeCompile(shader, undefined as never);
  return { vertex: shader.vertexShader, fragment: shader.fragmentShader };
}

describe('a cushion that gives', () => {
  afterEach(() => {
    leaveSeat(boss);
    leaveSeat(student);
  });

  it('is pressed only where somebody is, and comes back up when he goes', () => {
    expect(pressedSpots()).toBe(0);
    boss.slice(0, 3).forEach((spot) => Object.assign(spot, { depth: 0.03, shade: 0.5 }));
    pressSeat(boss, boss);
    expect(pressedSpots()).toBe(3);
    student.forEach((spot) => Object.assign(spot, { depth: 0.03, shade: 0.5 }));
    pressSeat(student, student);
    expect(pressedSpots()).toBe(8);
    leaveSeat(boss);
    expect(pressedSpots()).toBe(5);
    leaveSeat(student);
    expect(pressedSpots()).toBe(0);
  });

  it('goes into the shader once, in every place it is needed, and has a key of its own', () => {
    const material = new MeshStandardMaterial();
    takeSeat(material);
    takeSeat(material);
    const { vertex, fragment } = compiled(material);
    expect(vertex.match(/float seatPush\(/g)).toHaveLength(1);
    expect(vertex).toContain('transformed -= back');
    expect(fragment).toContain('diffuseColor.rgb *=');
    expect(fragment).toContain('normal = normalize(normal + seen');
    expect(material.customProgramCacheKey()).toMatch(/-seat$/);
    expect(new MeshStandardMaterial().customProgramCacheKey()).not.toMatch(/-seat$/);
  });
});
