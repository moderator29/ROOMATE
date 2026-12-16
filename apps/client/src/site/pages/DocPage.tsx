/**
 * A reading page: the guide and the legal pages share one layout.
 * Filled in the pages slice; see docs/LANDING-BRIEF.md §9.
 */

import type { SitePage } from '../siteRoute.ts';
import { Nav } from '../landing/Nav.tsx';
import { Footer } from '../landing/Footer.tsx';

export interface DocPageProps {
  readonly page: SitePage;
}

export function DocPage({ page }: DocPageProps): React.JSX.Element {
  return (
    <>
      <Nav current={page === 'guide' ? 'guide' : undefined} />
      <main id="main" tabIndex={-1} />
      <Footer />
    </>
  );
}
