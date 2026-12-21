/**
 * Seven in the morning on Market Row.
 *
 * The greeting is set across the whole street, behind the flatmates and in
 * front of the city, so the words stand in the world. Each flatmate is its
 * own cut-out: tap one and it says where it was. As the page leaves, the
 * layers part at their own depths and the street comes closer.
 */

import { useId, useRef, useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { vars } from '../../ui/style.ts';
import { HERO } from '../copy/landing.ts';
import { useSiteAccount } from '../account/siteAccount.ts';
import { useScene } from '../day/useScene.ts';
import { HERO_CAST, HERO_PLATE } from '../media/landingPictures.ts';
import { PlayKey } from '../PlayKey.tsx';
import styles from './hero.module.css';

/** A bank of snow in front of the flatmates, lit from the left. The words stand on it. */
function Drift({
  className,
  box,
  shape,
}: {
  readonly className: string | undefined;
  readonly box: string;
  readonly shape: string;
}): React.JSX.Element {
  const id = useId();
  return (
    <svg className={className} viewBox={box} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="0.35">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.45" stopColor="var(--site-snow)" />
          <stop offset="0.8" stopColor="var(--site-snow-shade)" />
          <stop offset="1" stopColor="var(--site-snow)" />
        </linearGradient>
      </defs>
      <path d={shape} fill={`url(#${id})`} />
    </svg>
  );
}

export function Hero(): React.JSX.Element {
  const signedIn = useSiteAccount((s) => s.status === 'signedIn');
  const name = useSiteAccount((s) => s.name);
  const returning = useSiteAccount((s) => s.returning);
  const [talking, setTalking] = useState<string | null>(null);
  const section = useRef<HTMLElement>(null);
  const plate = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLHeadingElement>(null);
  const cast = useRef<HTMLDivElement>(null);

  useScene(section, (p) => {
    if (plate.current === null || words.current === null || cast.current === null) return;
    plate.current.style.transform = `translate3d(0, ${(p * 10).toFixed(2)}%, 0) scale(${(1 + p * 0.12).toFixed(4)})`;
    words.current.style.transform = `translate3d(0, ${(p * 46).toFixed(2)}%, 0)`;
    cast.current.style.transform = `translate3d(0, ${(p * -4).toFixed(2)}%, 0) scale(${(1 + p * 0.1).toFixed(4)})`;
  });

  return (
    <section
      ref={section}
      className={styles.hero}
      id="top"
      aria-labelledby="hero-title"
      data-testid="site-hero"
    >
      <div className={styles.stage}>
        <div ref={plate} className={styles.plate}>
          <picture>
            <source media="(orientation: portrait)" srcSet={HERO_PLATE.tall} />
            <img src={HERO_PLATE.wide} alt="" fetchPriority="high" decoding="async" />
          </picture>
        </div>

        <h1
          id="hero-title"
          ref={words}
          className={styles.title}
          aria-label={HERO.headline.join(' ')}
        >
          {HERO.headline.map((word, index) => (
            <span key={word} className={styles.word}>
              <span className={styles.wordInner} style={vars({ '--i': String(index) })}>
                {word}
              </span>
            </span>
          ))}
        </h1>

        <div ref={cast} className={styles.cast} role="group" aria-label={HERO.castLabel}>
          {HERO.cast.map((member, index) => {
            const on = talking === member.id;
            return (
              <button
                key={member.id}
                type="button"
                className={cx(styles.member, on && styles.memberOn)}
                style={vars({ '--i': String(index) })}
                aria-label={member.name}
                aria-expanded={on}
                aria-describedby={on ? 'hero-says' : undefined}
                onClick={() => {
                  setTalking(on ? null : member.id);
                }}
                data-testid={`site-hero-${member.id}`}
              >
                {on ? (
                  <span
                    id="hero-says"
                    className={cx(styles.says, index > 1 && styles.saysLeft)}
                    role="status"
                  >
                    {member.line}
                  </span>
                ) : null}
                <img src={HERO_CAST[member.id]} alt="" width={384} height={557} />
              </button>
            );
          })}
        </div>

        <Drift
          className={styles.driftWide}
          box="0 0 1440 460"
          shape="M0 62C96 30 226 34 338 98c96 55 150 146 262 196 128 57 300 40 452 44 150 4 262 40 388 26v96H0Z"
        />
        <Drift
          className={styles.driftTall}
          box="0 0 390 320"
          shape="M0 26c54-20 104-12 158 6 74 24 142 8 232-20v308H0Z"
        />

        <div className={styles.words}>
          <p className={styles.turn}>{HERO.turn}</p>
          <p className={styles.lede}>{HERO.lede}</p>
          <div className={styles.go} data-hero-end="">
            <PlayKey
              label={signedIn || returning ? HERO.continue : HERO.play}
              className={styles.play}
              testId="site-hero-play"
            />
            {signedIn ? (
              <p className={styles.signedIn} data-testid="site-hero-signed-in">
                {HERO.signedInAs} <strong>{name}</strong>
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
