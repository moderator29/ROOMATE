/**
 * The first screen (docs/LANDING-BRIEF.md §5.1): a framed card holding the
 * game's own street at night, edge to edge, with the words low on the left
 * and the raccoons in the light on the right. It is whole before any 3D
 * arrives (the still is in the page); the live street fades up over it
 * once three.js and the raccoons are here, only where WebGL 2 is.
 *
 * The opening is one choreography on the identity's motion tokens: the
 * night lifts off the street, the eyebrow decodes, the headline rises line
 * by line while the crown line draws out of it, then the lede, the keys,
 * the rule and the motto, and a beat later one light pass crosses the gold.
 */

import { lazy, Suspense, useEffect, useState } from 'react';
import { ArrowRight, ChevronDown, MapPin } from '../../ui/icons/site.ts';
import { Flourish } from '../brand/Flourish.tsx';
import { BRAND, HERO } from '../copy/landing.ts';
import { useSiteAccount } from '../account/siteAccount.ts';
import { Decode } from '../Decode.tsx';
import { PlayKey } from '../PlayKey.tsx';
import { SiteLink, scrollToSection } from '../SiteLink.tsx';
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

/** Milliseconds into the opening each beat lands. */
const BEAT = { eyebrow: 500, title: 760, line: 140, lede: 1250, keys: 1400, rule: 1600 } as const;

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
  const delay = (ms: number): React.CSSProperties => ({ animationDelay: `${ms}ms` });

  return (
    <section className={styles.hero} id="top" aria-labelledby="hero-title" data-testid="site-hero">
      <div className={styles.card}>
        <div className={styles.stage} role="img" aria-label={HERO.sceneLabel}>
          <picture>
            <source
              media="(orientation: portrait)"
              srcSet="/assets/site/hero-still-tall.webp"
              type="image/webp"
            />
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
        <span className={styles.shadeSide} aria-hidden="true" />
        <span className={styles.shadeLow} aria-hidden="true" />
        <span className={styles.glint} aria-hidden="true" />

        <div className={styles.content}>
          <p className={styles.eyebrow} style={delay(BEAT.eyebrow)}>
            <Decode text={HERO.eyebrow} delay={BEAT.eyebrow} />
          </p>
          <h1 id="hero-title" className={styles.title}>
            {HERO.headline.map((line, index) => (
              <span key={line} className={styles.line}>
                <span className={styles.lineInner} style={delay(BEAT.title + index * BEAT.line)}>
                  {line}
                </span>
                {index === 0 ? (
                  <Flourish kind="line" delay={BEAT.title + 260} className={styles.flourish} />
                ) : null}
              </span>
            ))}
          </h1>
          <p className={styles.lede} style={delay(BEAT.lede)}>
            {HERO.lede}
          </p>

          <div className={styles.actions} style={delay(BEAT.keys)}>
            <PlayKey
              label={again ? HERO.continue : HERO.play}
              line={again ? HERO.continueLine : HERO.playLine}
              testId="site-hero-play"
            />
            <SiteLink href="/#s-world" className={styles.explore} testId="site-hero-explore">
              {HERO.explore}
              <ArrowRight size={18} />
            </SiteLink>
          </div>

          <div className={styles.account} style={delay(BEAT.keys + 120)}>
            {signedIn ? (
              <p className={styles.signedIn} data-testid="site-hero-signed-in">
                {HERO.signedInAs} <strong>{name}</strong>
              </p>
            ) : (
              <>
                <button
                  type="button"
                  className={styles.textKey}
                  onClick={() => {
                    openCard('signup');
                  }}
                  data-testid="site-hero-create"
                >
                  {HERO.create}
                </button>
                <span className={styles.dot} aria-hidden="true" />
                <button
                  type="button"
                  className={styles.textKey}
                  onClick={() => {
                    openCard('signin');
                  }}
                  data-testid="site-hero-sign-in"
                >
                  {HERO.signIn}
                </button>
              </>
            )}
          </div>

          <div className={styles.motto} style={delay(BEAT.rule)}>
            <Flourish kind="rule" delay={BEAT.rule} />
            <p className={styles.mottoText}>{BRAND.motto}</p>
          </div>
        </div>

        <div className={styles.readout} aria-hidden="true">
          <span className={styles.place}>
            <MapPin size={14} />
            {HERO.place}
          </span>
          <span className={styles.liveTag}>
            <span className={sceneReady ? styles.liveDot : styles.stillDot} />
            {sceneReady ? HERO.live : HERO.still}
          </span>
        </div>

        <a
          className={styles.cue}
          href="#s-game"
          onClick={(event) => {
            event.preventDefault();
            scrollToSection('s-game');
          }}
        >
          <span>{HERO.scroll}</span>
          <ChevronDown size={16} />
        </a>
      </div>
    </section>
  );
}
