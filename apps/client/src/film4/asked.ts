/**
 * Film 4, the world tour (`WORLD_SHOTS`): development builds only, behind
 * `&film=world&shot=<id>`. Nothing in a shipped bundle reaches the lens.
 */

export function worldShotAsked(): string | null {
  if (typeof window === 'undefined' || !import.meta.env.DEV) return null;
  const query = new URLSearchParams(window.location.search);
  /* The site's stills (`stills/stillStage.ts`) want the same empty stage: no player, no marks. */
  if (query.get('film') === 'still') return 'still';
  if (query.get('film') !== 'world') return null;
  return query.get('shot');
}
