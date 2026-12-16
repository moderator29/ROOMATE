/**
 * Which surface an address belongs to: the public site or the game.
 *
 * The game has always lived at `/` behind a hash router (`#home`, `#play`),
 * and the installed app opens at `/`. So the rule keeps every one of those
 * addresses meaning what it meant (docs/LANDING-BRIEF.md §5):
 *
 *   - `/` with no hash and no query is the landing, for a browser visitor;
 *   - the installed app (`display-mode: standalone`) always opens the game;
 *   - any `#route` is the game, wherever it is;
 *   - any query the app reads (`?viewer`, `?play`, the dev flags) is the
 *     game; tracking tags on a shared link are not a reason to skip the
 *     landing;
 *   - `/guide`, `/faq`, `/collections`, `/privacy`, `/terms` and `/rules`
 *     are the site's pages;
 *   - `/play` is the game's own address, which the landing sends people to.
 */

export const SITE_PAGES = ['guide', 'faq', 'collections', 'privacy', 'terms', 'rules'] as const;
export type SitePage = (typeof SITE_PAGES)[number];

export type Surface =
  | { readonly kind: 'landing' }
  | { readonly kind: 'page'; readonly page: SitePage }
  | { readonly kind: 'game' };

export interface Address {
  readonly pathname: string;
  readonly search: string;
  readonly hash: string;
  /** True when the page runs as the installed app. */
  readonly standalone: boolean;
}

/** The game's own address. */
export const GAME_PATH = '/play';

/** Query keys a shared link may carry that say nothing to the app. */
const TRACKING = /^(?:utm_[a-z]+|ref|fbclid|gclid|msclkid)$/;

function isSitePage(value: string): value is SitePage {
  return (SITE_PAGES as readonly string[]).includes(value);
}

/** Only the app's own keys count; a link from a campaign still lands. */
function asksTheApp(search: string): boolean {
  const keys = [...new URLSearchParams(search).keys()];
  return keys.some((key) => !TRACKING.test(key));
}

export function surfaceFor(address: Address): Surface {
  const path = address.pathname.replace(/\/+$/, '') || '/';
  const page = path.slice(1);
  if (isSitePage(page)) return { kind: 'page', page };
  if (path !== '/') return { kind: 'game' };
  if (address.standalone) return { kind: 'game' };
  const hash = address.hash.replace(/^#\/?/, '');
  if (hash !== '' && hash !== 'top' && !hash.startsWith('s-')) return { kind: 'game' };
  if (asksTheApp(address.search)) return { kind: 'game' };
  return { kind: 'landing' };
}

/** The path a site page is served at. */
export function pathFor(surface: Surface): string {
  switch (surface.kind) {
    case 'landing':
      return '/';
    case 'page':
      return `/${surface.page}`;
    case 'game':
      return GAME_PATH;
  }
}

/** Reads the address this window is on. */
export function currentAddress(): Address {
  /* Safari on iPhone says so on `navigator`, not through the media query. */
  const apple: Navigator & { readonly standalone?: boolean } = window.navigator;
  const standalone =
    window.matchMedia('(display-mode: standalone)').matches || apple.standalone === true;
  return {
    pathname: window.location.pathname,
    search: window.location.search,
    hash: window.location.hash,
    standalone,
  };
}
