/**
 * The landing. The page is one day in ROOMATE and scroll is time: it opens
 * at seven on a snowy morning and ends at seven the next one. The hero
 * paints first; everything under it is one lazy chunk, asked for at once.
 */

import { lazy, Suspense, useEffect, useRef } from 'react';
import { DayDock } from '../day/DayDock.tsx';
import { runHours } from '../day/hours.ts';
import { Footer } from './Footer.tsx';
import { Hero } from './Hero.tsx';
import { Nav } from './Nav.tsx';
import styles from './landing.module.css';

const Below = lazy(async () => {
  const module = await import('../sections/Below.tsx');
  return { default: module.Below };
});

export function Landing(): React.JSX.Element {
  const main = useRef<HTMLElement>(null);
  useEffect(() => (main.current === null ? undefined : runHours(main.current)), []);
  return (
    <>
      <Nav overHero />
      <main ref={main} id="main" tabIndex={-1} className={styles.main}>
        <Hero />
        <Suspense fallback={<div className={styles.wait} />}>
          <Below />
        </Suspense>
      </main>
      <Footer />
      <DayDock />
    </>
  );
}
