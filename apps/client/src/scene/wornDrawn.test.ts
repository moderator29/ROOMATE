import { describe, expect, it } from 'vitest';
import { PLAYABLE_CHARACTERS, getCharacter, showsOn } from '@roomate/content';
import { drawnWear } from './WornItems.tsx';

describe('what is drawn of an outfit', () => {
  const outfit = { face: 'dark-shades', head: 'baseball-cap' };

  it('never draws eyewear on a raccoon whose art has his own', () => {
    const boss = drawnWear(outfit, 'boss');
    expect(boss.map((entry) => entry.slot)).toEqual(['head']);
  });

  it('draws it on one who has none', () => {
    /* The Delivery Rider: a helmet and no frames anywhere in his art. */
    const drawn = drawnWear(outfit, 'rider').map((entry) => entry.slot);
    expect(drawn).toContain('face');
    expect(drawn).toContain('head');
  });

  it('agrees with the flag for every playable raccoon', () => {
    for (const character of PLAYABLE_CHARACTERS) {
      const face = drawnWear(outfit, character.id).some((entry) => entry.slot === 'face');
      expect(face, character.id).toBe(!getCharacter(character.id).ownEyewear);
      expect(showsOn(character.id, 'head'), character.id).toBe(true);
    }
  });
});
