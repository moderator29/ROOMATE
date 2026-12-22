import { describe, expect, it } from 'vitest';
import { NEAR_FADE } from '@roomate/content';
import {
  cornerFade,
  occlusionFade,
  playCameraLive,
  registerDirectorCamera,
  registerPlayCamera,
  solidity,
} from './nearFade.ts';

const camera = { x: 0, y: 4, z: 8 };
const player = { x: 0, y: 1, z: 0 };

describe('fading the characters in the way, and only them', () => {
  it('leaves somebody close to the camera solid when they hide nothing', () => {
    /* The founder's photo: near the lens, off to the side of the player. */
    expect(occlusionFade(camera, { x: 2.5, y: 1, z: 5 }, player)).toBe(1);
  });

  it('fades somebody standing on the line to the player', () => {
    expect(occlusionFade(camera, { x: 0.2, y: 2, z: 3 }, player)).toBe(NEAR_FADE.occludedOpacity);
  });

  it('does not draw a back across the bottom of the picture, not even as a ghost', () => {
    /* A shopper two metres from a street lens that stands 4.7 behind him. */
    const lens = { x: 0, y: 1.9, z: 4.6 };
    const him = { x: 0, y: 0.7, z: 0 };
    expect(occlusionFade(lens, { x: -0.6, y: 0.7, z: 2.8 }, him)).toBe(0);
    /* The same body well off to the side hides nothing. */
    expect(occlusionFade(lens, { x: -2, y: 0.7, z: 2.8 }, him)).toBe(1);
  });

  it('never fades the player, or somebody beside him', () => {
    expect(occlusionFade(camera, player, player)).toBe(1);
    expect(occlusionFade(camera, { x: 0.3, y: 1, z: 0.3 }, player)).toBe(1);
  });

  it('leaves solid whoever is behind the player or behind the camera', () => {
    expect(occlusionFade(camera, { x: 0, y: 0, z: -3 }, player)).toBe(1);
    expect(occlusionFade(camera, { x: 0, y: 5, z: 12 }, player)).toBe(1);
  });

  it('does not draw a body the lens is inside', () => {
    expect(occlusionFade(camera, { x: 0.1, y: 4, z: 8.2 }, null)).toBe(0);
  });
});

describe("keeping the thumbs' corners clear", () => {
  it('fades somebody near the camera in a bottom corner', () => {
    expect(cornerFade({ x: -0.8, y: -0.7 }, 2)).toBe(NEAR_FADE.cornerOpacity);
    expect(cornerFade({ x: 0.8, y: -0.7 }, 2)).toBe(NEAR_FADE.cornerOpacity);
  });

  it('leaves the corners alone once the buttons are put away', () => {
    expect(cornerFade({ x: -0.8, y: -0.7 }, 2, false)).toBe(1);
    expect(cornerFade({ x: 0.8, y: -0.7 }, 2, false)).toBe(1);
  });

  it('leaves the middle, the top and anybody far away alone', () => {
    expect(cornerFade({ x: 0, y: -0.7 }, 2)).toBe(1);
    expect(cornerFade({ x: -0.8, y: 0.5 }, 2)).toBe(1);
    expect(cornerFade({ x: -0.8, y: -0.7 }, NEAR_FADE.cornerNearM + 1)).toBe(1);
  });
});

describe('a film camera never draws a ghost (16 December, Film 2)', () => {
  const ghost = (): number => NEAR_FADE.occludedOpacity;
  const corner = (): number => NEAR_FADE.cornerOpacity;

  it('draws a body in the way solid when no play camera is running', () => {
    /* The founder's last two stills: close to the lens, in a bottom corner, over another raccoon. */
    expect(solidity(true, false, 1.2, ghost, corner)).toBe(1);
    expect(solidity(true, false, NEAR_FADE.insideM * 0.5, ghost, corner)).toBe(1);
  });

  it('is all or nothing under a director: hidden only with the lens inside him', () => {
    for (let d = 0; d <= 3; d += 0.01) {
      const solid = solidity(true, false, d, ghost, corner);
      expect(solid === 0 || solid === 1).toBe(true);
    }
    expect(solidity(true, false, NEAR_FADE.directorInsideM * 0.5, ghost, corner)).toBe(0);
    /* A close-up on a face is never hidden. */
    expect(NEAR_FADE.directorInsideM).toBeLessThan(0.3);
  });

  it('still fades a body in the way of the play camera, and never the exempt', () => {
    expect(solidity(true, true, 3, ghost, () => 1)).toBe(NEAR_FADE.occludedOpacity);
    expect(solidity(true, true, 3, () => 1, corner)).toBe(NEAR_FADE.cornerOpacity);
    expect(solidity(false, true, 3, ghost, corner)).toBe(1);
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
