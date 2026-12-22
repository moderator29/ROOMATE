/**
 * The one root: the public site or the game, never both.
 *
 * The landing paints from this chunk alone. The game — its shell, its
 * screens, the content tables and three.js — is a separate download that
 * starts only when somebody asks to play, or when the address is the game's
 * own (`siteRoute.ts`). Only one of the two is ever mounted, so the site's
 * hero scene and the flat never hold two WebGL contexts at once.
 */

import { lazy, Suspense, useEffect } from 'react';
import { ErrorBoundary } from '../ui/ErrorBoundary.tsx';
import { Curtain } from './curtain/Curtain.tsx';
import { SITE_TEXT } from './copy/site.ts';
import { SiteApp } from './SiteApp.tsx';
import { SiteFailure } from './SiteFailure.tsx';
import { loadGame } from './gameLoader.tsx';
import { startSurfaceSync, useSurface } from './surface.ts';

const Game = lazy(() => loadGame());

export function Entrance(): React.JSX.Element {
  const surface = useSurface((s) => s.surface);
  useEffect(() => startSurfaceSync(), []);

  if (surface.kind === 'game') {
    return (
      /* The same night and crown the curtain closed on, so a slow line shows it, not a blank. */
      <ErrorBoundary fallback={(error) => <SiteFailure error={error} />}>
        <Suspense fallback={<Curtain held label={SITE_TEXT.entering} />}>
          <Game />
        </Suspense>
      </ErrorBoundary>
    );
  }
  return <SiteApp surface={surface} />;
}
