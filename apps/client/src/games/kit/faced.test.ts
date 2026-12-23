import { describe, expect, it } from 'vitest';
import { Vector3 } from 'three';
import { facedBox } from './faced.ts';

describe('a block with one worn face', () => {
  it('is as big as it was asked to be, in ten triangles or twenty', () => {
    const whole = facedBox(2, 1, 0.5, 0.05);
    whole.computeBoundingBox();
    expect(whole.boundingBox?.getSize(new Vector3()).toArray()).toEqual([2, 1, 0.5]);
    expect(whole.getAttribute('position').count).toBe(60);
    expect(facedBox(2, 1, 0.5, 0.05, 'front').getAttribute('position').count).toBe(30);
  });

  it('faces outwards everywhere', () => {
    const shape = facedBox(2, 1, 0.5, 0.05);
    const at = shape.getAttribute('position');
    const normal = shape.getAttribute('normal');
    for (let i = 0; i < at.count; i += 1) {
      const p = new Vector3().fromBufferAttribute(at, i);
      expect(p.dot(new Vector3().fromBufferAttribute(normal, i))).toBeGreaterThan(0);
    }
  });
});
