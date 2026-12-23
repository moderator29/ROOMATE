import { describe, expect, it } from 'vitest';
import { NEAR_FADE } from '@roomate/content';
import {
  playCameraLive,
  registerDirectorCamera,
  registerPlayCamera,
  solidity,
} from './nearFade.ts';

describe('a body goes only where the lens is nearly touching it', () => {
  it('draws everybody whole from an arm away, in front of the player or not', () => {
    for (let d = NEAR_FADE.softFromM; d <= 12; d += 0.1) expect(solidity(true, true, d)).toBe(1);
  });

  it('eases him away as the lens comes to him, and has him gone before it is in him', () => {
    let last = 1;
    for (let d = NEAR_FADE.softFromM; d >= 0; d -= 0.01) {
      const solid = solidity(true, true, d);
      expect(solid).toBeLessThanOrEqual(last);
      expect(last - solid).toBeLessThan(0.05);
      last = solid;
    }
    expect(solidity(true, true, NEAR_FADE.goneM)).toBe(0);
  });

  it('never softens somebody who is being watched getting into bed', () => {
    expect(solidity(false, true, 0.3)).toBe(1);
  });
});

describe('a film camera never draws a ghost (16 December, Film 2)', () => {
  it('draws a body in the way solid when no play camera is running', () => {
    /* The founder's last two stills: close to the lens, in a bottom corner, over another raccoon. */
    expect(solidity(true, false, 1.2)).toBe(1);
    expect(solidity(true, false, 0.45)).toBe(1);
  });

  it('is all or nothing under a director: hidden only with the lens inside him', () => {
    for (let d = 0; d <= 3; d += 0.01) {
      const solid = solidity(true, false, d);
      expect(solid === 0 || solid === 1).toBe(true);
    }
    expect(solidity(true, false, NEAR_FADE.directorInsideM * 0.5)).toBe(0);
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
