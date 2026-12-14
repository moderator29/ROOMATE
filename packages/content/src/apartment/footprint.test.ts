import { describe, expect, it } from 'vitest';
import { MOVEMENT } from '../palette.js';
import { INTERIORS } from '../building/index.js';
import { blocksWalking, standSpots } from './footprint.js';
import type { InteriorObjectDef } from './types.js';

const chair: InteriorObjectDef = {
  id: 'test-chair',
  kind: 'chair',
  room: 'living',
  x: 2,
  z: 2,
  width: 0.45,
  depth: 0.45,
  height: 0.85,
  rotation: 0,
  solid: false,
};

describe('furniture has a footprint', () => {
  it('makes floor furniture solid whatever its entry says', () => {
    expect(blocksWalking(chair)).toBe(true);
  });

  it('leaves a thing on a shelf, and a rug, to their own flag', () => {
    expect(blocksWalking({ ...chair, elevation: 0.9 })).toBe(false);
    expect(blocksWalking({ ...chair, kind: 'rug' })).toBe(false);
  });

  it('keeps a seat that is somebody’s standing spot walkable', () => {
    expect(blocksWalking(chair, [{ x: 2.1, z: 2 }], MOVEMENT.radius)).toBe(false);
  });

  it('keeps the wardrobe the founder walked through solid', () => {
    for (const interior of Object.values(INTERIORS)) {
      const spots = standSpots(interior.objects);
      for (const object of interior.objects.filter((o) => o.kind === 'wardrobe')) {
        expect(blocksWalking(object, spots, MOVEMENT.radius), object.id).toBe(true);
      }
    }
  });
});
