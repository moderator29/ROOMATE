import { describe, expect, it } from 'vitest';
import { CHARACTER_SIZE } from '@roomate/content';
import { drawIn, keepsOf, trunkWidth, type SlimShape } from './slimBody.ts';

const { lean, broad } = CHARACTER_SIZE.slim;

/** A trunk of two joints, a head above it, and one point on each, `out` to the side. */
function shapeOf(out: number): SlimShape {
  const joints = ['Hips', 'Neck', 'Head'];
  const position: number[] = [];
  const skinIndex: number[] = [];
  const skinWeight: number[] = [];
  const add = (y: number, joint: number): void => {
    position.push(out, y, 0);
    skinIndex.push(joint, 0, 0, 0);
    skinWeight.push(1, 0, 0, 0);
  };
  for (let y = 0.41; y < 0.8; y += 0.02) add(y, 0);
  add(0.95, 2);
  return {
    position: new Float32Array(position),
    skinIndex,
    skinWeight,
    joints,
    jointPosition: [0, 0.4, 0, 0, 0.8, 0, 0, 0.85, 0],
  };
}

describe('a raccoon drawn slimmer', () => {
  it('takes most off the broadest and leaves a lean one the most', () => {
    expect(keepsOf(0)).toBe(lean.keeps);
    expect(keepsOf(1)).toBeCloseTo(broad.keeps, 9);
    expect(keepsOf(0.14)).toBeLessThan(lean.keeps);
    expect(keepsOf(0.14)).toBeGreaterThan(broad.keeps);
  });

  it('reads how broad his trunk is', () => {
    expect(trunkWidth(shapeOf(0.15), 1)).toBeCloseTo(0.15, 5);
  });

  it('draws his trunk in at its own height, and never his head', () => {
    const shape = shapeOf(0.15);
    const before = shape.position.slice();
    drawIn(shape, 1, 0.7);
    expect(shape.position[0]).toBeCloseTo(0.15 * 0.7, 5);
    expect(shape.position[1]).toBeCloseTo(before[1] ?? 0, 6);
    expect([...shape.position.slice(-3)]).toEqual([...before.slice(-3)]);
  });
});
