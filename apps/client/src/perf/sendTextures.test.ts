import { describe, expect, it } from 'vitest';
import { Group, Mesh, MeshStandardMaterial, Texture, type WebGLRenderer } from 'three';
import { sendSome, texturesUnder } from './sendTextures.ts';

function picture(): Texture {
  const texture = new Texture({ width: 1, height: 1 });
  texture.needsUpdate = true;
  return texture;
}

describe('sending textures ahead', () => {
  it('finds each one once, under a root that is hidden, and not in its hidden parts', () => {
    const [seen, unseen] = [picture(), picture()];
    const root = new Group();
    const hidden = new Mesh(undefined, new MeshStandardMaterial({ map: unseen }));
    hidden.visible = false;
    root.add(new Mesh(undefined, new MeshStandardMaterial({ map: seen, normalMap: seen })), hidden);
    root.visible = false;
    expect(texturesUnder(root)).toEqual([seen]);
  });

  it('stops when the share of the frame is spent, and carries on the next', () => {
    const sent: Texture[] = [];
    const gl = { initTexture: (t: Texture) => sent.push(t) } as unknown as WebGLRenderer;
    const queue = [picture(), picture()];
    const longAgo = performance.now() - 1000;
    expect(sendSome(gl, queue, longAgo)).toBe(false);
    expect(sent).toHaveLength(1);
    expect(sendSome(gl, queue, longAgo)).toBe(true);
    expect(sent).toHaveLength(2);
  });
});
