/**
 * Pitch film 2 (`PITCH2_SHOTS`): development builds only, behind
 * `&film=pitch2&shot=<id>`. Nothing in the game's own bundle reaches the
 * film's code unless this answers with a shot.
 */

export function pitch2ShotAsked(): string | null {
  if (typeof window === 'undefined' || !import.meta.env.DEV) return null;
  const query = new URLSearchParams(window.location.search);
  if (query.get('film') !== 'pitch2') return null;
  return query.get('shot');
}
