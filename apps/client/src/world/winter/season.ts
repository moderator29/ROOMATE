/**
 * Which season the street is dressed for. Development builds take
 * `&season=winter`, for the pitch film and its stills; the game's own
 * calendar decides it once seasons ship.
 */
export function winterAsked(): boolean {
  if (typeof window === 'undefined' || !import.meta.env.DEV) return false;
  return new URLSearchParams(window.location.search).get('season') === 'winter';
}
