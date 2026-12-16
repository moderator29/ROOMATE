/**
 * The landing (docs/LANDING-BRIEF.md §5): one evening in the city told as
 * a short film you scroll. Every section below the hero arrives as it is
 * reached and loads its own pictures and models only then.
 */

import { Hero } from './Hero.tsx';
import { Nav } from './Nav.tsx';
import { Footer } from './Footer.tsx';

export function Landing(): React.JSX.Element {
  return (
    <>
      <Nav overHero />
      <main id="main" tabIndex={-1}>
        <Hero />
      </main>
      <Footer />
    </>
  );
}
