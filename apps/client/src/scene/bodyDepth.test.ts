/**
 * A body is hidden by whatever is in front of it, face included.
 *
 * A still showed eyes, brows and a nose over the back of a van. They were
 * the front of a head standing inside the van, not a face drawn over it:
 * the face is painted by the body's own shader, on the body's own mesh. This
 * keeps it so, because a face with depth settings of its own would show
 * through seats, doors and other raccoons.
 */
import { describe, expect, it } from 'vitest';
import { BoxGeometry, Group, LessEqualDepth, Mesh, MeshStandardMaterial, Texture } from 'three';
import type { WebGLProgramParametersWithUniforms, WebGLRenderer } from 'three';
import { applyFade, ownMaterials } from './nearFade.ts';
import { tuneCharacterMaterials } from './studio/characterMaterial.ts';

const sources = import.meta.glob<string>(
  ['./face/*.ts', './furLife.ts', './nearFade.ts', './studio/characterMaterial.ts'],
  { query: '?raw', import: 'default', eager: true },
);

describe('a raccoon and what is in front of it', () => {
  it('is drawn with a plain depth test, solid or faded', () => {
    const root = new Group();
    const mesh = new Mesh(new BoxGeometry(), new MeshStandardMaterial());
    root.add(mesh);
    tuneCharacterMaterials(root, {} as WebGLRenderer, 'bosslady', {
      environment: new Texture(),
      intensity: 1,
    });
    const mine = ownMaterials(root);
    expect(mine).toHaveLength(1);
    for (const opacity of [1, 0.4]) {
      applyFade(mine, opacity);
      for (const material of mine) {
        expect(material.depthTest).toBe(true);
        expect(material.depthWrite).toBe(true);
        expect(material.depthFunc).toBe(LessEqualDepth);
        expect(material.polygonOffset).toBe(false);
      }
      expect(mesh.renderOrder).toBe(0);
    }
  });

  it('has no face, fur or fade shader that moves its depth', () => {
    const files = Object.entries(sources).filter(([path]) => !path.includes('.test.'));
    expect(files.length).toBeGreaterThan(4);
    for (const [path, source] of files) {
      expect(source, path).not.toMatch(/gl_FragDepth|gl_Position\.z|depthTest|polygonOffset/);
    }
  });

  it('keeps the fur, metal and glass it was tuned with in his own copy', () => {
    const root = new Group();
    const mesh = new Mesh(new BoxGeometry(), new MeshStandardMaterial());
    root.add(mesh);
    const studio = { environment: new Texture(), intensity: 1 };
    tuneCharacterMaterials(root, {} as WebGLRenderer, 'boss', studio);
    const tuned = mesh.material;
    ownMaterials(root);
    expect(mesh.material).not.toBe(tuned);
    expect(mesh.material.customProgramCacheKey()).toBe('roomate-character-boss');
    const shader = { uniforms: {}, vertexShader: '', fragmentShader: '#include <common>' };
    mesh.material.onBeforeCompile(
      shader as unknown as WebGLProgramParametersWithUniforms,
      {} as WebGLRenderer,
    );
    expect(shader.fragmentShader).toContain('roomateHsv');
  });
});
