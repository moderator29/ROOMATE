/**
 * The first screen (docs/LANDING-BRIEF.md §5.1): the live city behind, the
 * mark, the headline and the way in. It is whole before any 3D arrives —
 * the still is in the page — and the live scene fades up over it once
 * three.js and the raccoons are here, only where WebGL 2 is.
 *
 * The opening is one choreography on the identity's motion tokens: the
 * night lifts off the street, the crown perches on its O and the letters
 * rise, the bar drops in, the headline arrives line by line, then the
 * lede, then the keys, and a beat later one light pass crosses the gold.
 */

import { lazy, Suspense, useEffect, useState } from 'react';
import { ChevronDown, LogIn, UserPlus } from '../../ui/icons/site.ts';
import { RoomateMark } from '../brand/RoomateMark.tsx';
import { BRAND, HERO } from '../copy/landing.ts';
import { useSiteAccount } from '../account/siteAccount.ts';
import { Decode } from '../Decode.tsx';
import { PlayKey } from '../PlayKey.tsx';
import { scrollToSection } from '../SiteLink.tsx';
import { HeroClock } from './HeroClock.tsx';
import styles from './hero.module.css';

const HeroScene = lazy(async () => {
  const module = await import('./HeroScene.tsx');
  return { default: module.HeroScene };
});

/** True when the browser can give us WebGL 2 and nobody asked for stillness. */
function canLive(): boolean {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try {
    return document.createElement('canvas').getContext('webgl2') !== null;
  } catch {
    return false;
  }
}

export function Hero(): React.JSX.Element {
  const status = useSiteAccount((s) => s.status);
  const name = useSiteAccount((s) => s.name);
  const returning = useSiteAccount((s) => s.returning);
  const openCard = useSiteAccount((s) => s.openCard);
  const [live, setLive] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);

  /* The scene is asked for after the first paint, never before it. */
  useEffect(() => {
    if (!canLive()) return;
    const start = (): void => {
      setLive(true);
    };
    const idle = window.requestIdleCallback?.(start, { timeout: 900 });
    const timer = idle === undefined ? window.setTimeout(start, 300) : 0;
    return () => {
      if (idle !== undefined) window.cancelIdleCallback(idle);
      window.clearTimeout(timer);
    };
  }, []);

  const signedIn = status === 'signedIn';
  const again = signedIn || returning;

  return (
    <section className={styles.hero} id="top" aria-labelledby="hero-title" data-testid="site-hero">
      <div className={styles.stage} aria-hidden="true">
        <picture>
          <source srcSet="/assets/site/hero-still.webp" type="image/webp" />
          <img
            className={styles.still}
            src="/assets/site/hero-still.jpg"
            alt=""
            fetchPriority="high"
            decoding="async"
          />
        </picture>
        {live ? (
          <Suspense fallback={null}>
            <div className={sceneReady ? styles.liveOn : styles.live}>
              <HeroScene
                onReady={() => {
                  setSceneReady(true);
                }}
              />
            </div>
          </Suspense>
        ) : null}
        <span className={styles.veil} />
      </div>
      <span className={styles.shadeLeft} aria-hidden="true" />
      <span className={styles.shadeLow} aria-hidden="true" />
      <span className={styles.frame} aria-hidden="true" />

      <div className={styles.content}>
        <RoomateMark height={64} reveal label={BRAND.markLabel} className={styles.mark} />
        <p className={styles.kicker}>
          <span className={styles.dot} aria-hidden="true" />
          <Decode text={HERO.kicker} delay={700} />
        </p>
        <h1 id="hero-title" className={styles.title}>
          {HERO.headline.map((line, index) => (
            <span key={line} className={styles.line} style={{ animationDelay: `${1050 + index * 140}ms` }}>
              <span className={styles.lineInner}>{line}</span>
            </span>
          ))}
        </h1>
        <p className={styles.lede}>{HERO.lede}</p>

        <div className={styles.actions}>
          <PlayKey
            label={again ? HERO.continue : HERO.play}
            line={again ? HERO.continueLine : HERO.playLine}
            testId="site-hero-play"
          />
          {signedIn ? (
            <p className={styles.signedIn} data-testid="site-hero-signed-in">
              {HERO.signedInAs} <strong>{name}</strong>
            </p>
          ) : (
            <div className={styles.account}>
              <button
                type="button"
                className={styles.create}
                onClick={() => {
                  openCard('signup');
                }}
                data-testid="site-hero-create"
              >
                <UserPlus size={18} />
                {HERO.create}
              </button>
              <button
                type="button"
                className={styles.signIn}
                onClick={() => {
                  openCard('signin');
                }}
                data-testid="site-hero-sign-in"
              >
                <LogIn size={16} />
                {HERO.signIn}
              </button>
            </div>
          )}
        </div>
      </div>

      <HeroClock className={styles.clock} />

      <a
        className={styles.cue}
        href="#s-raccoons"
        onClick={(event) => {
          event.preventDefault();
          scrollToSection('s-raccoons');
        }}
      >
        <span>{HERO.scroll}</span>
        <ChevronDown size={16} />
      </a>
    </section>
  );
}
