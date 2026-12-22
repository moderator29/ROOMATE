import { describe, expect, it } from 'vitest';
import { MeshStandardMaterial, type Vector4, type WebGLProgramParametersWithUniforms } from 'three';
import { REST } from '@roomate/content';
import { pressSeat, takePresses } from './seatPress.ts';

/** What a sofa's shader is given: the presses, and its own source. */
function compiled(): { presses: Vector4[]; vertex: string } {
  const material = new MeshStandardMaterial();
  takePresses(material);
  const shader = {
    uniforms: {},
    vertexShader: '#include <common>\nvoid main() {\n#include <begin_vertex>\n}',
    fragmentShader: '',
  } as unknown as WebGLProgramParametersWithUniforms;
  // The hook never touches the renderer.
  material.onBeforeCompile(shader, undefined as never);
  return {
    presses: (shader.uniforms as { roomatePresses: { value: Vector4[] } }).roomatePresses.value,
    vertex: shader.vertexShader,
  };
}

describe('a cushion under a sitter', () => {
  it('is pressed while he sits, follows him, and comes back when he gets up', () => {
    const { presses } = compiled();
    const who = {};
    pressSeat(who, 1, 0.3, 2, 0.03);
    pressSeat(who, 1.2, 0.3, 2, 0.04);
    const down = presses.filter((press) => press.w > 0);
    expect(down).toHaveLength(1);
    expect(down[0]?.x).toBeCloseTo(1.2);
    pressSeat(who, 1.2, 0.3, 2, 0);
    expect(presses.every((press) => press.w === 0)).toBe(true);
  });

  it('leaves the ones already sat alone when the room is full', () => {
    const { presses } = compiled();
    const crowd = Array.from({ length: REST.seat.dent.slots + 2 }, () => ({}));
    crowd.forEach((who, i) => {
      pressSeat(who, i, 0.3, 0, 0.04);
    });
    expect(presses.map((press) => press.x)).toEqual(presses.map((_, i) => i));
    for (const who of crowd) pressSeat(who, 0, 0, 0, 0);
    expect(presses.every((press) => press.w === 0)).toBe(true);
  });

  it('is drawn into the material', () => {
    const { vertex } = compiled();
    expect(vertex).toContain('uniform vec4 roomatePresses[');
    expect(vertex).toContain('transformed -=');
  });
});
