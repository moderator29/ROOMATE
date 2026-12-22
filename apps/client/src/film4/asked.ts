import type { WorldShot } from '@roomate/content';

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

/** What the film tools (`tools/film/`) put in the page before it loads: the shot as data. */
type Filmed = typeof globalThis & { __filmShot?: WorldShot };

/**
 * The shot a film tool handed over with the page, or null. A shot list is
 * written as data and tried on a frozen build, with no new build a lens. The
 * page is opened with `film=world` for an empty stage (no player, no HUD), or
 * without it for real play with the lens on top.
 */
export function shotHanded(): WorldShot | null {
  if (typeof window === 'undefined' || !import.meta.env.DEV) return null;
  return (globalThis as Filmed).__filmShot ?? null;
}
