/**
 * The document as a public page rather than a game screen.
 *
 * The game locks the page: no scroll, no zoom, no text selection
 * (CLAUDE.md §3, `styles/global.css`). A website must do all three, and a
 * reader who needs to zoom must be able to (WCAG 1.4.4). So while the site
 * is mounted the root carries `data-surface="site"`, which `site.css`
 * releases, and the viewport stops forbidding zoom. Both are put back the
 * moment the game takes over.
 */

import { useEffect, useLayoutEffect } from 'react';

const GAME_VIEWPORT =
  'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover';
const SITE_VIEWPORT = 'width=device-width, initial-scale=1.0, viewport-fit=cover';

export function useSiteDocument(title: string): void {
  /* Before the first paint, or the game's fonts are fetched for one frame of it. */
  useLayoutEffect(() => {
    const root = document.documentElement;
    const viewport = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    root.dataset['surface'] = 'site';
    /* `index.html` painted the snow until now; `site.css` has it from here. */
    delete root.dataset['boot'];
    viewport?.setAttribute('content', SITE_VIEWPORT);
    return () => {
      delete root.dataset['surface'];
      viewport?.setAttribute('content', GAME_VIEWPORT);
    };
  }, []);

  useEffect(() => {
    document.title = title;
  }, [title]);
}
