import { describe, expect, it } from 'vitest';
import { BoxGeometry, MeshBasicMaterial, Texture, WebGLRenderTarget } from 'three';
import { letGoOfDrawn } from './letGo.ts';

/** What a renderer does the first time it draws something: listen, and stop when told. */
function drawnBy(things: readonly (BoxGeometry | MeshBasicMaterial | Texture)[]): Set<object> {
  const kept = new Set<object>();
  for (const thing of things) {
    kept.add(thing);
    const forget = (): void => {
      thing.removeEventListener('dispose', forget);
      kept.delete(thing);
    };
    thing.addEventListener('dispose', forget);
  }
  return kept;
}

describe('a finished canvas is let go', () => {
  it('leaves no listener on what the page keeps', () => {
    letGoOfDrawn();
    const things = [new MeshBasicMaterial(), new BoxGeometry(), new Texture()];
    const first = drawnBy(things);
    const second = drawnBy(things);
    expect(letGoOfDrawn()).toBe(3);
    expect([first.size, second.size]).toEqual([0, 0]);
  });

  it('leaves a picture drawn on the card alone', () => {
    const target = new WebGLRenderTarget(1, 1);
    let told = 0;
    const count = (): void => {
      told += 1;
    };
    target.addEventListener('dispose', count);
    target.texture.addEventListener('dispose', count);
    letGoOfDrawn();
    expect(told).toBe(0);
  });

  it('notes a thing again when the next renderer draws it', () => {
    const material = new MeshBasicMaterial();
    drawnBy([material]);
    letGoOfDrawn();
    const next = drawnBy([material]);
    expect(next.size).toBe(1);
    expect(letGoOfDrawn()).toBe(1);
    expect(next.size).toBe(0);
    expect(letGoOfDrawn()).toBe(0);
  });
});
