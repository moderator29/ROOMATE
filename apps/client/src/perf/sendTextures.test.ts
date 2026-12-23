import { describe, expect, it } from 'vitest';
import { Group, Mesh, MeshStandardMaterial, Texture, type WebGLRenderer } from 'three';
import { sendSome, texturesUnder } from './sendTextures.ts';

function picture(size = 1): Texture {
  const texture = new Texture({ width: size, height: size });
  texture.needsUpdate = true;
  return texture;
}

/** A graphics card that remembers what it was sent. */
function card(sent: Texture[], frame: () => number): WebGLRenderer {
  const known = new Map<Texture, { __version: number }>();
  return {
    initTexture: (texture: Texture) => {
      sent.push(texture);
      known.set(texture, { __version: texture.version });
    },
    properties: { get: (texture: Texture) => known.get(texture) ?? {} },
    info: {
      render: {
        get frame() {
          return frame();
        },
      },
    },
  } as unknown as WebGLRenderer;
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
    const gl = card(sent, () => 1);
    const queue = [picture(), picture()];
    const longAgo = performance.now() - 1000;
    expect(sendSome(gl, queue, longAgo, true)).toBe(false);
    expect(sent).toHaveLength(1);
    expect(sendSome(gl, queue, longAgo, true)).toBe(true);
    expect(sent).toHaveLength(2);
  });

  it('sends no more than its share of a frame while he plays, whoever asks', () => {
    const sent: Texture[] = [];
    let frame = 10;
    const gl = card(sent, () => frame);
    const mine = [picture(600), picture(600)];
    const yours = [picture(600)];
    const now = performance.now();
    expect(sendSome(gl, mine, now, false)).toBe(false);
    expect(sendSome(gl, yours, now, false)).toBe(false);
    expect(sent).toHaveLength(1);
    frame += 1;
    expect(sendSome(gl, yours, performance.now(), false)).toBe(true);
  });

  it('gives a picture too big for any share a frame of its own', () => {
    const sent: Texture[] = [];
    let frame = 30;
    const gl = card(sent, () => frame);
    const queue = [picture(1024), picture(10)];
    sendSome(gl, queue, performance.now(), false);
    expect(sent).toHaveLength(1);
    frame += 1;
    expect(sendSome(gl, queue, performance.now(), false)).toBe(true);
    expect(sent).toHaveLength(2);
  });

  it('does not send again what the card has', () => {
    const sent: Texture[] = [];
    const gl = card(sent, () => 20);
    const shared = picture();
    sendSome(gl, [shared], performance.now(), false);
    sendSome(gl, [shared], performance.now(), false);
    expect(sent).toHaveLength(1);
  });
});
