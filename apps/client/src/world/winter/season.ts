/**
 * Which season the street is dressed for: `SEASON` in `packages/content`
 * (one source, winter for this build). Development builds can override it
 * with `&season=winter` or `&season=summer`, for the pitch films and stills.
 */

import { SEASON, type Season } from '@roomate/content';

export function seasonNow(): Season {
  if (typeof window !== 'undefined' && import.meta.env.DEV) {
    const asked = new URLSearchParams(window.location.search).get('season');
    if (asked === 'winter' || asked === 'summer') return asked;
  }
  return SEASON;
}

export function winterAsked(): boolean {
  return seasonNow() === 'winter';
}
