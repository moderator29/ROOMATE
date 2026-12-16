import { describe, expect, it } from 'vitest';
import { NEAR_FADE } from '@roomate/content';
import { cornerFade, occlusionFade } from './nearFade.ts';

const camera = { x: 0, y: 4, z: 8 };
const player = { x: 0, y: 1, z: 0 };

describe('fading the characters in the way, and only them', () => {
  it('leaves somebody close to the camera solid when they hide nothing', () => {
    /* The founder's photo: near the lens, off to the side of the player. */
    expect(occlusionFade(camera, { x: 2.5, y: 1, z: 5 }, player)).toBe(1);
  });

  it('fades somebody standing on the line to the player', () => {
    expect(occlusionFade(camera, { x: 0.2, y: 2.4, z: 4.2 }, player)).toBe(
      NEAR_FADE.occludedOpacity,
    );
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
