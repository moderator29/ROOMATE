import { describe, expect, it } from 'vitest';
import { focusRingShape } from './focusRingShape.ts';

/** How far the clearly drawn part of the ring reaches, in metres across. */
function lineWidth(radius: number): number {
  const shape = focusRingShape(radius, '#f5b427');
  const at = shape.getAttribute('position');
  const tint = shape.getAttribute('color');
  const solid: number[] = [];
  for (let i = 0; i < at.count; i += 1) {
    if (tint.getW(i) > 0.5) solid.push(Math.hypot(at.getX(i), at.getY(i)));
  }
  return Math.max(...solid) - Math.min(...solid);
}

describe('the ring round the thing in reach', () => {
  it('is a line under two centimetres, as fine round a sofa as round a mug', () => {
    expect(lineWidth(0.34)).toBeLessThan(0.02);
    expect(lineWidth(0.9)).toBeCloseTo(lineWidth(0.34), 4);
  });

  it('faces up, so it is drawn when it lies on the floor', () => {
    const shape = focusRingShape(0.5, '#f5b427');
    shape.computeVertexNormals();
    expect(shape.getAttribute('normal').getZ(2)).toBeGreaterThan(0.9);
  });
});
