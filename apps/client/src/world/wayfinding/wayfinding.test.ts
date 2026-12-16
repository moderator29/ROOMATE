import { describe, expect, it } from 'vitest';
import {
  PLATFORM_GATES,
  RIVERSIDE_BOARDING,
  riversideHallSigns,
  riversidePlatformSigns,
  riversideTactile,
} from '@roomate/content';
import { facesOf, signBatches } from './signMeshes.ts';
import { tactilePieces } from './Tactile.tsx';
import { gateLayout } from '../rail/PlatformGates.tsx';

describe('the sign kit', () => {
  it('draws a whole hall of signs as two face batches and two body batches', () => {
    const signs = riversideHallSigns();
    const batches = signBatches(signs, null, () => 10);
    const quads =
      (batches.lit.getIndex()?.count ?? 0) / 6 + (batches.floor.getIndex()?.count ?? 0) / 6;
    expect(quads).toBe(facesOf(signs).length);
    expect(batches.rods.every((rod) => rod.size[1] > 0)).toBe(true);
  });

  it('paints floor signs flat on the floor', () => {
    const batches = signBatches(riversidePlatformSigns(), null);
    const y = batches.floor.getAttribute('position');
    for (let i = 0; i < y.count; i += 1) expect(y.getY(i)).toBeLessThan(0.02);
  });

  it('lays tactile guides and warning pads', () => {
    const pieces = tactilePieces(riversideTactile());
    expect(pieces.base.length).toBe(riversideTactile().length);
    expect(pieces.relief.length).toBeGreaterThan(pieces.base.length);
  });
});

describe('platform gates', () => {
  it('opens a pair of leaves at every boarding position and nowhere else', () => {
    const layout = gateLayout();
    expect(layout.leaves).toHaveLength(RIVERSIDE_BOARDING.length * 2);
    for (const glass of layout.glass) {
      for (const door of RIVERSIDE_BOARDING) {
        if (Math.abs(glass.at[2] - (door.edgeZ + door.inward * PLATFORM_GATES.inset)) > 0.01)
          continue;
        expect(Math.abs(glass.at[0] - door.x)).toBeGreaterThan(PLATFORM_GATES.opening / 2);
      }
    }
  });
});
