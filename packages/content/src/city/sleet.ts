/**
 * Sleet: rain and snow falling together (the founder, 16 December: "Mix
 * rain with snow"). In winter a rain day falls as sleet (`season`); the
 * client draws it (`apps/client/src/world/winter/`, `scene/WindowRain.tsx`)
 * and these are the dials.
 *
 * Budget, on a phone: one draw call for the rain streaks, one for the
 * flakes (the snowfall's own, thinned), one for the umbrellas and one for
 * the rain on the flat's windows. The ripples and the brighter wet are
 * terms in shaders the street already draws.
 */

import type { Season } from '../season.js';

export const SLEET = {
  /** The season in which a rain day falls as sleet. */
  season: 'winter' as Season,

  /** Raindrops in the box that travels with the camera. Two vertices each, one draw call. */
  drops: 3200,
  /** The box round the camera the drops wrap in, metres: across and up. */
  boxM: 30,
  boxHighM: 16,
  /** Metres a second down, slowest and fastest drop. Real rain falls at 4 to 9. */
  fallMin: 6.5,
  fallMax: 9,
  /** How long a streak is drawn, as seconds of its own fall: the eye's blur. */
  streakS: 0.045,
  /** The drift the wind gives the drops, metres a second (x, z): more than the snow's. */
  drift: [1.1, 0.35] as const,
  /** How bright a streak is, 0 to 1, against the dark. */
  dropOpacity: 0.4,
  /** Streaks fade in between these distances from the lens, metres. */
  dropNearM: [1.5, 4.5] as const,

  /** The snowfall's share that still falls in sleet, and how much faster wet flakes fall. */
  flakeShare: 0.5,
  flakeFallScale: 1.9,

  /** The street's wet, 0 to 1: soaked, past the winter's own. */
  wet: 1,
  /** Extra share of the road and paving that holds standing water. */
  puddleExtra: 0.1,
  /** How strongly drops ring the puddles, 0 to 1. */
  ripple: 1,
  /** Rings a second, per ripple cell; and a cell's size, metres. */
  rippleRate: 1.3,
  rippleCellM: 0.32,
  /** A lamp's reflection in the wet road, times its dry-weather strength. */
  glint: 1.6,

  /** The share of people out of doors who walk under an umbrella. */
  umbrellaShare: 0.45,
  /** Canopy colours: plain, quiet, the street's own; no brand, no flag. */
  umbrellaColours: ['#1f2a3a', '#2b2b2e', '#6b2a2a', '#2f4a3a', '#b58a2c', '#3a3f5c'] as const,
  /** Canopy radius and how far it rides over the head, metres at a 1.31 m figure. */
  umbrellaRadiusM: 0.48,
  umbrellaOverHeadM: 0.2,

  /** Rain running down the flat's windows. */
  window: {
    /** Drops per metre of glass, across and down: the grid the shader runs. */
    cellsPerM: [9, 5] as const,
    /** Seconds a running drop takes to fall one cell, slowest and fastest. */
    runS: [0.9, 2.2] as const,
    /** How visible the water is on the glass, 0 to 1. */
    opacity: 0.55,
    /** The share of the glass a drop runs down at any moment. */
    running: 0.42,
  },
} as const;
