import { describe, expect, it } from 'vitest';
import { VEHICLE_LOOK } from '@roomate/content';
import { HELD_WITHIN_M, holdViewer } from './heldViewer.ts';

/** How often a cab standing right on the line changes its body while the lens does this. */
function changes(lens: (frame: number) => number): number {
  const held = { x: Number.NaN, z: Number.NaN };
  const cab = { x: 0, z: VEHICLE_LOOK.detailM };
  let was: boolean | null = null;
  let count = 0;
  for (let frame = 0; frame < 600; frame += 1) {
    const from = holdViewer(held, { x: 0, z: lens(frame) });
    const near = Math.hypot(cab.x - from.x, cab.z - from.z) < VEHICLE_LOOK.detailM;
    if (was !== null && near !== was) count += 1;
    was = near;
  }
  return count;
}

describe('a cab on the line between its two bodies', () => {
  it('keeps the one it has while the lens sways', () => {
    expect(changes((frame) => Math.sin(frame / 7) * HELD_WITHIN_M * 0.45)).toBe(0);
  });

  it('changes once when he walks past the line', () => {
    expect(changes((frame) => frame * 0.03 - 5)).toBe(1);
  });
});
