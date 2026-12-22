import { ShaderLib, type WebGLProgramParametersWithUniforms, type WebGLRenderer } from 'three';
import { describe, expect, it } from 'vitest';
import { BOTTLE_EDGE } from '@roomate/content';
import { edgedGlass, paintedMaterialFor } from './materials.ts';

describe('edgedGlass', () => {
  it('tints and thickens the plastic by its sides, before it is lit, in a shader of its own', () => {
    const material = edgedGlass(BOTTLE_EDGE);
    const shader = {
      uniforms: {},
      vertexShader: ShaderLib.physical.vertexShader,
      fragmentShader: ShaderLib.physical.fragmentShader,
    } as WebGLProgramParametersWithUniforms;
    /* The patch writes text and never asks the renderer for anything. */
    material.onBeforeCompile(shader, {} as WebGLRenderer);
    const at = shader.fragmentShader.indexOf('diffuseColor.a = mix(');
    expect(at).toBeGreaterThan(shader.fragmentShader.indexOf('#include <normal_fragment_maps>'));
    expect(at).toBeLessThan(shader.fragmentShader.indexOf('#include <lights_physical_fragment>'));
    expect(shader.uniforms).toHaveProperty('uEdge');
    expect(material.customProgramCacheKey()).not.toBe(
      paintedMaterialFor('glass', 1).customProgramCacheKey(),
    );
  });
});
