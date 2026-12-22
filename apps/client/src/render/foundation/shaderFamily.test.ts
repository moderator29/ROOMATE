import { MeshStandardMaterial, type WebGLRenderer } from 'three';
import { describe, expect, it } from 'vitest';
import { joinFamily } from './shaderFamily.ts';

type Shader = Parameters<MeshStandardMaterial['onBeforeCompile']>[0];

const patched = (material: MeshStandardMaterial): Shader => {
  const shader = { uniforms: {}, fragmentShader: '', vertexShader: '' } as unknown as Shader;
  material.onBeforeCompile(shader, {} as WebGLRenderer);
  return shader;
};

const furry = (tail: number): MeshStandardMaterial => {
  const material = new MeshStandardMaterial();
  joinFamily(material, 'fur', (shader) => {
    shader.uniforms['tail'] = { value: tail };
    shader.vertexShader += 'fur';
  });
  return material;
};

describe('a shader family', () => {
  it('has one shader for all its materials, each with its own values', () => {
    const [one, other] = [furry(1), furry(2)];
    expect(one.customProgramCacheKey()).toBe(other.customProgramCacheKey());
    expect(patched(one).uniforms['tail']).toEqual({ value: 1 });
    expect(patched(other).uniforms['tail']).toEqual({ value: 2 });
  });

  it('keeps apart two materials that were already patched differently', () => {
    const plain = furry(1);
    const hazy = new MeshStandardMaterial();
    hazy.onBeforeCompile = (shader) => {
      shader.fragmentShader += 'haze';
    };
    const named = new MeshStandardMaterial();
    named.customProgramCacheKey = () => 'stone';
    for (const material of [hazy, named])
      joinFamily(material, 'fur', (shader) => {
        shader.vertexShader += 'fur';
      });
    expect(new Set([plain, hazy, named].map((m) => m.customProgramCacheKey())).size).toBe(3);
    expect(patched(hazy)).toMatchObject({ fragmentShader: 'haze', vertexShader: 'fur' });
  });
});
