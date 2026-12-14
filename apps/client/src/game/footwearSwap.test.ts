import { describe, expect, it } from 'vitest';
import { FOOTWEAR_SWAP } from '@roomate/content';
import { slippersToWear, swapStage, swappedOutfit } from './footwearSwap.ts';

describe('changing into slippers, as the body does it', () => {
  it('keeps the shoes on until he is bent to the floor', () => {
    expect(swapStage(0)).toBe('before');
    expect(swapStage(FOOTWEAR_SWAP.shoesOff - 0.01)).toBe('before');
  });

  it('has his feet bare between shoes off and slippers on', () => {
    const shod = { feet: 'canvas-shoes', head: 'baseball-cap' };
    const bare = swappedOutfit(shod, swapStage(FOOTWEAR_SWAP.shoesOff + 0.01), 'house-slippers');
    expect(bare.feet).toBeUndefined();
    expect(bare.head).toBe('baseball-cap');
  });

  it('ends in the slippers, everything else as it was', () => {
    const shod = { feet: 'canvas-shoes', head: 'baseball-cap' };
    const after = swappedOutfit(shod, swapStage(1), 'fur-slippers');
    expect(after).toEqual({ feet: 'fur-slippers', head: 'baseball-cap' });
  });

  it('only puts on slippers he owns, house pair first', () => {
    expect(slippersToWear([{ itemId: 'canvas-shoes' }])).toBeUndefined();
    const lines = [{ itemId: 'fur-slippers' }, { itemId: 'house-slippers' }];
    expect(slippersToWear(lines)?.itemId).toBe('house-slippers');
  });
});
