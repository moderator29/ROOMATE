import { describe, expect, it } from 'vitest';
import { BufferAttribute, BufferGeometry } from 'three';
import { withoutParts } from './meshSkip.ts';

/** Four triangles over six vertices. */
function body(): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(18), 3));
  geometry.setIndex(new BufferAttribute(new Uint16Array([0, 1, 2, 1, 2, 3, 2, 3, 4, 3, 4, 5]), 1));
  return geometry;
}

describe('a body without a part of it', () => {
  it('leaves out the listed triangles and keeps the rest in order', () => {
    const whole = body();
    const without = withoutParts(whole, [
      Uint8Array.from([0, 1, 0, 0]),
      Uint8Array.from([0, 0, 0, 1]),
    ]);
    expect(Array.from(without?.getIndex()?.array ?? [])).toEqual([0, 1, 2, 2, 3, 4]);
  });

  it('is the same vertices by reference, and the model is untouched', () => {
    const whole = body();
    const without = withoutParts(whole, [Uint8Array.from([1, 0, 0, 0])]);
    expect(without?.getAttribute('position')).toBe(whole.getAttribute('position'));
    expect(whole.getIndex()?.count).toBe(12);
  });

  it("is nothing when there is nothing to leave out or the list is another body's", () => {
    const whole = body();
    expect(withoutParts(whole, [undefined])).toBeNull();
    expect(withoutParts(whole, [Uint8Array.from([0, 0, 0, 0])])).toBeNull();
    expect(withoutParts(whole, [Uint8Array.from([1, 0])])).toBeNull();
  });
});
