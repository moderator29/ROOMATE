/**
 * A link on the site that knows where it goes.
 *
 * Every link is a real `<a href>`, so it opens in a new tab, can be copied
 * and works with no script. A plain click is caught and taken in the page:
 *
 *   - `/guide`, `/privacy`, ... change the site page without a reload;
 *   - `/play` and `/play#route` go into the game through the crown curtain;
 *   - `#s-section` and `/#s-section` glide to that section of the landing.
 */

import type { MouseEvent, ReactNode } from 'react';
import { SITE_PAGES, type SitePage } from './siteRoute.ts';
import { useSurface } from './surface.ts';
import { useCurtain } from './curtain/curtainStore.ts';

export interface SiteLinkProps {
  readonly href: string;
  readonly className?: string | undefined;
  readonly children: ReactNode;
  readonly onNavigate?: (() => void) | undefined;
  readonly testId?: string | undefined;
  readonly ariaLabel?: string | undefined;
  readonly ariaCurrent?: 'page' | undefined;
}

function isSitePage(value: string): value is SitePage {
  return (SITE_PAGES as readonly string[]).includes(value);
}

/** Glides to a landing section, or jumps when the reader asked for less motion. */
export function scrollToSection(id: string): void {
  const target = document.getElementById(id);
  if (target === null) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' });
  window.history.replaceState(null, '', `#${id}`);
  target.focus({ preventScroll: true });
}

export function SiteLink({
  href,
  className,
  children,
  onNavigate,
  testId,
  ariaLabel,
  ariaCurrent,
}: SiteLinkProps): React.JSX.Element {
  const visit = useSurface((s) => s.visit);
  const surface = useSurface((s) => s.surface);
  const close = useCurtain((s) => s.close);

  const onClick = (event: MouseEvent<HTMLAnchorElement>): void => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const url = new URL(href, window.location.href);
    if (url.origin !== window.location.origin) return;
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const hash = url.hash.replace(/^#/, '');

    if (path === '/play') {
      event.preventDefault();
      onNavigate?.();
      close(hash === '' ? 'play' : hash);
      return;
    }
    if (path === '/' && hash.startsWith('s-')) {
      event.preventDefault();
      onNavigate?.();
      if (surface.kind === 'landing') {
        scrollToSection(hash);
      } else {
        visit({ kind: 'landing' });
        window.requestAnimationFrame(() => {
          scrollToSection(hash);
        });
      }
      return;
    }
    if (path === '/') {
      event.preventDefault();
      onNavigate?.();
      visit({ kind: 'landing' });
      return;
    }
    const page = path.slice(1);
    if (isSitePage(page)) {
      event.preventDefault();
      onNavigate?.();
      visit({ kind: 'page', page });
    }
  };

  return (
    <a
      href={href}
      className={className}
      onClick={onClick}
      data-testid={testId}
      aria-label={ariaLabel}
      aria-current={ariaCurrent}
    >
      {children}
    </a>
  );
}
