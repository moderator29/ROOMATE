/**
 * How bright a thing must be out of doors before it glows.
 *
 * The glow is for lamps, lit signs and tail lights. By day the sun makes snow,
 * white paint and pale stone brighter than any lamp, so it starts above the
 * most a white thing can give back at that hour, and comes down with the sun
 * to where the lamps are the bright things again. Pure.
 */

import { Color } from 'three';
import { POST_FX, SKY_FILL } from '@roomate/content';
import { outdoorSun } from '../scene/lighting/outdoorSun.ts';

const luma = ({ r, g, b }: Color): number => r * 0.2126 + g * 0.7152 + b * 0.0722;
const SKY = luma(new Color(SKY_FILL.sky));

/** The light a pure white face turned to the sun gives back, in the scene's own light. */
export function sunlitWhite(hour: number, cloud: number): number {
  const { strength, colour, fill } = outdoorSun(hour, cloud);
  /* The sun is drawn at twice its strength (`RenderFoundation.tsx`). */
  return (strength * 2 * luma(colour) + fill * SKY) / Math.PI;
}

/** `cloud` from none (0) to a whole lid of it (1), as the street's own light takes it. */
export function glowsFrom(hour: number, cloud: number): number {
  return Math.max(POST_FX.bloomThreshold, sunlitWhite(hour, cloud) * POST_FX.bloomOverSunlitWhite);
}
