/**
 * The public site: the landing and its reading pages, the real account card
 * and the curtain into the game. See docs/LANDING-BRIEF.md.
 */

import { lazy, Suspense, useEffect } from 'react';
import { ErrorBoundary } from '../ui/ErrorBoundary.tsx';
import { mayBeSignedIn, useSiteAccount } from './account/siteAccount.ts';
import { Curtain } from './curtain/Curtain.tsx';
import { Landing } from './landing/Landing.tsx';
import { bringGameAhead } from './gameAhead.ts';
import { PAGE_TITLES, SITE_TEXT } from './copy/site.ts';
import type { Surface } from './siteRoute.ts';
import { SiteFailure } from './SiteFailure.tsx';
import { useSiteDocument } from './useSiteDocument.ts';
import './site.css';

const AccountEntry = lazy(async () => {
  const module = await import('./account/AccountEntry.tsx');
  return { default: module.AccountEntry };
});

const DocPage = lazy(async () => {
  const module = await import('./pages/DocPage.tsx');
  return { default: module.DocPage };
});

export interface SiteAppProps {
  readonly surface: Exclude<Surface, { kind: 'game' }>;
}

export function SiteApp({ surface }: SiteAppProps): React.JSX.Element {
  const awake = useSiteAccount((s) => s.awake);
  const wake = useSiteAccount((s) => s.wake);
  useSiteDocument(surface.kind === 'landing' ? PAGE_TITLES.landing : PAGE_TITLES[surface.page]);

  /* Woken once the page is quiet, and only where somebody has signed in before. */
  useEffect(() => {
    if (!mayBeSignedIn()) return undefined;
    const idle = window.requestIdleCallback?.(wake, { timeout: 4000 });
    const timer = idle === undefined ? window.setTimeout(wake, 2500) : 0;
    return () => {
      if (idle !== undefined) window.cancelIdleCallback(idle);
      window.clearTimeout(timer);
    };
  }, [wake]);

  /* The built site only: while developing there is no list to read. */
  useEffect(() => (import.meta.env.PROD ? bringGameAhead() : undefined), []);

  return (
    <ErrorBoundary fallback={(error) => <SiteFailure error={error} />}>
      {surface.kind === 'landing' ? (
        <Landing />
      ) : (
        <Suspense fallback={<div className="site-page-wait" />}>
          <DocPage key={surface.page} page={surface.page} />
        </Suspense>
      )}
      {awake ? (
        <Suspense fallback={null}>
          <AccountEntry />
        </Suspense>
      ) : null}
      <Curtain label={SITE_TEXT.entering} />
    </ErrorBoundary>
  );
}
