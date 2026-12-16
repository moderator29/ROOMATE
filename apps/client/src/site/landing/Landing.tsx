/**
 * The landing (docs/LANDING-BRIEF.md §5): the hero paints first; everything
 * under it is one lazy chunk, asked for at once and drawn when it lands,
 * each section arriving as it is reached.
 */

import { lazy, Suspense } from 'react';
import { Hero } from './Hero.tsx';
import { Nav } from './Nav.tsx';
import { Footer } from './Footer.tsx';
import styles from './landing.module.css';

const Below = lazy(async () => {
  const module = await import('../sections/Below.tsx');
  return { default: module.Below };
});

export function Landing(): React.JSX.Element {
  return (
    <>
      <Nav overHero />
      <main id="main" tabIndex={-1}>
        <Hero />
        <Suspense fallback={<div className={styles.wait} />}>
          <Below />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
