import { describe, expect, it } from 'vitest';
import { FLAT_3B } from '@roomate/content';
import { blocksNothing } from './FurnitureModel.tsx';

describe('the shade of lamps on a ceiling', () => {
  it('has none of flat 3B’s downlights standing in the sun', () => {
    const downlights = FLAT_3B.objects.filter(({ kind }) => kind === 'ceiling-light');
    expect(downlights.length).toBeGreaterThan(3);
    for (const { kind, id } of downlights) expect(blocksNothing(kind, 0), id).toBe(true);
  });

  it('is left to what stands or hangs in the room', () => {
    for (const kind of ['pendant-lamp', 'sofa', 'lamp', 'plant'] as const)
      expect(blocksNothing(kind, 0), kind).toBe(false);
  });
});
