import { describe, expect, it } from 'vitest';
import { NEAR_FADE } from '@roomate/content';
import {
  playCameraLive,
  registerDirectorCamera,
  registerPlayCamera,
  solidity,
} from './nearFade.ts';

describe('a body is drawn whole or, with the lens inside it, not at all', () => {
  it("is whole in front of the player and at arm's length", () => {
    for (let d = NEAR_FADE.insideM; d <= 12; d += 0.05) expect(solidity(true, d)).toBe(1);
    expect(solidity(true, NEAR_FADE.insideM * 0.9)).toBe(0);
    expect(NEAR_FADE.insideM).toBeLessThan(0.4);
  });
});

describe('a film camera never draws a ghost (16 December, Film 2)', () => {
  it('draws a body in the way solid when no play camera is running', () => {
    /* The founder's last two stills: close to the lens, in a bottom corner, over another raccoon. */
    expect(solidity(false, 1.2)).toBe(1);
    expect(solidity(false, 0.45)).toBe(1);
  });

  it('is all or nothing under a director: hidden only with the lens inside him', () => {
    for (let d = 0; d <= 3; d += 0.01) {
      const solid = solidity(false, d);
      expect(solid === 0 || solid === 1).toBe(true);
    }
    expect(solidity(false, NEAR_FADE.directorInsideM * 0.5)).toBe(0);
    /* A close-up on a face is never hidden. */
    expect(NEAR_FADE.directorInsideM).toBeLessThan(0.3);
  });

  it('knows a play camera only while one is registered', () => {
    expect(playCameraLive()).toBe(false);
    const first = registerPlayCamera();
    const second = registerPlayCamera();
    expect(playCameraLive()).toBe(true);
    first();
    first();
    expect(playCameraLive()).toBe(true);
    second();
    expect(playCameraLive()).toBe(false);
  });

  it('hands the view to a film shot played inside a world with a play camera', () => {
    const play = registerPlayCamera();
    expect(playCameraLive()).toBe(true);
    const film = registerDirectorCamera();
    expect(playCameraLive()).toBe(false);
    film();
    expect(playCameraLive()).toBe(true);
    play();
  });
});
