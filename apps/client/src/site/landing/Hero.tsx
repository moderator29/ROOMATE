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
 *
 * When a Film 4 loop is set in `heroLoop.ts`, it takes the live street's
 * place: one moving background, never two.
 */

import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { ChevronRight, ChevronDown, MapPin } from '../../ui/icons/site.ts';
import { Crown } from '../brand/Crown.tsx';
import { Flourish } from '../brand/Flourish.tsx';
import { BRAND, HERO } from '../copy/landing.ts';
import { useSiteAccount } from '../account/siteAccount.ts';
import { Decode } from '../Decode.tsx';
import { PlayKey } from '../PlayKey.tsx';
import { SiteLink, scrollToSection } from '../SiteLink.tsx';
import { HeroLoop } from './HeroLoop.tsx';
import { HERO_LOOP } from './heroLoop.ts';
import { useClock, useParallax } from './heroMotion.ts';
import styles from './hero.module.css';

const HeroScene = lazy(async () => {
  const module = await import('./HeroScene.tsx');
  return { default: module.HeroScene };
});

function stillness(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** True when the browser can give us WebGL 2 and nobody asked for stillness. */
function canLive(): boolean {
  if (stillness()) return false;
  try {
    return document.createElement('canvas').getContext('webgl2') !== null;
  } catch {
    return false;
  }
}

/** Milliseconds into the opening each beat lands. */
const BEAT = { eyebrow: 500, title: 760, word: 90, lede: 1350, keys: 1500, rule: 1700 } as const;

/** Light motes drifting through the street: positions are set in CSS. */
const MOTES = 16;

export function Hero(): React.JSX.Element {
  const status = useSiteAccount((s) => s.status);
  const name = useSiteAccount((s) => s.name);
  const returning = useSiteAccount((s) => s.returning);
  const openCard = useSiteAccount((s) => s.openCard);
  const [live, setLive] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);
  const card = useRef<HTMLDivElement>(null);
  useParallax(card);
  const clock = useClock();

  /* The scene is asked for after the first paint, never before it. */
  const [film] = useState(() => (stillness() ? null : HERO_LOOP));

  useEffect(() => {
    if (film !== null || !canLive()) return;
    const start = (): void => {
      setLive(true);
    };
    const idle = window.requestIdleCallback?.(start, { timeout: 900 });
    const timer = idle === undefined ? window.setTimeout(start, 300) : 0;
    return () => {
      if (idle !== undefined) window.cancelIdleCallback(idle);
      window.clearTimeout(timer);
    };
  }, [film]);

  const signedIn = status === 'signedIn';
  const again = signedIn || returning;
  const delay = (ms: number): React.CSSProperties => ({ animationDelay: `${ms}ms` });

  return (
    <section className={styles.hero} id="top" aria-labelledby="hero-title" data-testid="site-hero">
      <div className={styles.card} ref={card}>
        <div className={styles.stage} role="img" aria-label={HERO.sceneLabel}>
          <picture>
            <source
              media="(orientation: portrait)"
              srcSet="/media/hero-still-tall.webp"
              type="image/webp"
            />
            <source srcSet="/media/hero-still.webp" type="image/webp" />
            <img
              className={styles.still}
              src="/media/hero-still.jpg"
              alt=""
              fetchPriority="high"
              decoding="async"
            />
          </picture>
          {film === null ? null : <HeroLoop clip={film} />}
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
        <span className={styles.shadeTop} aria-hidden="true" />
        <span className={styles.vignette} aria-hidden="true" />
        <span className={styles.motes} aria-hidden="true">
          {Array.from({ length: MOTES }, (_, index) => (
            <i key={index} />
          ))}
        </span>
        <span className={styles.grain} aria-hidden="true" />
        <span className={styles.glint} aria-hidden="true" />
        <span className={styles.edge} aria-hidden="true" />

        <div className={styles.content}>
          <p className={styles.eyebrow} style={delay(BEAT.eyebrow)}>
            <Crown size={16} className={styles.eyebrowCrown} />
            <Decode text={HERO.eyebrow} delay={BEAT.eyebrow} />
          </p>
          <h1 id="hero-title" className={styles.title}>
            {HERO.headline.map((line, lineIndex) => {
              const words = line.split(' ');
              const before = HERO.headline
                .slice(0, lineIndex)
                .reduce((sum, earlier) => sum + earlier.split(' ').length, 0);
              const last = lineIndex === HERO.headline.length - 1;
              return (
                <span key={line} className={cx(styles.line, last && styles.lineBig)}>
                  {words.map((word, wordIndex) => (
                    <span key={`${word}-${String(wordIndex)}`} className={styles.word}>
                      <span
                        className={cx(
                          styles.wordInner,
                          last && wordIndex === words.length - 1 && styles.sheen,
                        )}
                        style={delay(BEAT.title + (before + wordIndex) * BEAT.word)}
                      >
                        {word}
                      </span>
                    </span>
                  ))}
                </span>
              );
            })}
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
              <ChevronRight size={18} />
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
          <span className={styles.awake}>
            <span className={styles.awakeDot} />
            {HERO.awake}
            <time className={styles.clock}>
              {clock.hours}
              <span className={styles.colon}>:</span>
              {clock.minutes}
            </time>
          </span>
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
