/**
 * Seven in the morning on Market Row.
 *
 * One photograph of the game, alone: the headline and what you are moving into,
 * in its sky, and the way in, on its road, stand on it. Tap a flatmate and it says where it was.
 * As the page leaves, the street comes closer and the headline lifts away.
 * Whose rent is due is said underneath, beside what is left of breakfast.
 */

import { Fragment, useEffect, useRef, useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { vars } from '../../ui/style.ts';
import { HERO } from '../copy/landing.ts';
import { useSiteAccount } from '../account/siteAccount.ts';
import { lessMotion, useScene } from '../day/useScene.ts';
import { HERO_SPOTS } from '../media/landingPictures.ts';
import { placed } from '../media/place.ts';
import place from '../media/place.module.css';
import scene from '../media/scene.module.css';
import { PlayKey } from '../PlayKey.tsx';
import { useHello, watchHour } from './hello.ts';
import { Flakes } from './Flakes.tsx';
import { HeroPicture } from './HeroPicture.tsx';
import { loosen } from './looseLetters.ts';
import { Spill } from './Spill.tsx';
import styles from './hero.module.css';

/** What follows each word: the greeting has its line, and the story breaks after two words or in three. */
const BREAKS = [
  undefined,
  styles.breakAlways,
  styles.breakThree,
  styles.breakTwo,
  styles.breakThree,
];

function rentLine(days: number): string {
  if (days === 0) return HERO.back.today;
  return days === 1 ? HERO.back.tomorrow : HERO.back.inDays(days);
}

export function Hero(): React.JSX.Element {
  const signedIn = useSiteAccount((s) => s.status === 'signedIn');
  const name = useSiteAccount((s) => s.name);
  const returning = useSiteAccount((s) => s.returning);
  const look = useHello((s) => s.look);
  const flat = useHello((s) => s.flat);
  /** Somebody who lives here is greeted by their own clock. Everybody else is told what happened. */
  const greeting = signedIn || returning ? HERO.hours[look] : HERO.greeting;
  const [talking, setTalking] = useState<string | null>(null);
  const run = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(watchHour, []);

  useScene(
    run,
    (p) => {
      if (picture.current !== null) {
        picture.current.style.transform = `scale(${(1 + p * 0.1).toFixed(4)})`;
      }
      if (title.current !== null) {
        title.current.style.transform = `translate3d(0, ${(p * -46).toFixed(2)}%, 0)`;
        title.current.style.opacity = (1 - p * 0.9).toFixed(3);
      }
    },
    0,
  );

  /* A mouse looks a little way round: the street moves one way, the headline less. */
  useEffect(() => {
    const node = run.current;
    if (node === null || lessMotion() || !window.matchMedia('(pointer: fine)').matches) return;
    const glance = (event: PointerEvent): void => {
      const x = event.clientX / window.innerWidth - 0.5;
      const y = event.clientY / window.innerHeight - 0.5;
      node.style.setProperty('--look-x', x.toFixed(3));
      node.style.setProperty('--look-y', y.toFixed(3));
    };
    node.addEventListener('pointermove', glance, { passive: true });
    return () => {
      node.removeEventListener('pointermove', glance);
    };
  }, []);

  /* The letters can be pushed about. */
  useEffect(() => {
    if (run.current === null || title.current === null || lessMotion()) return;
    return loosen(run.current, title.current);
  }, []);

  return (
    <section className={styles.hero} id="top" aria-labelledby="hero-title" data-testid="site-hero">
      <div ref={run} className={styles.run}>
        <div className={cx(scene.stage, styles.stage)} data-scene="" data-look={look}>
          <div
            ref={picture}
            className={cx(scene.box, styles.box, styles.street)}
            role="group"
            aria-label={HERO.castLabel}
          >
            <HeroPicture look={look} alt="" first />
            <Flakes />
            {HERO.cast.map((member, index) => {
              const spot = HERO_SPOTS[member.id];
              const on = talking === member.id;
              if (spot === undefined) return null;
              return (
                <button
                  key={member.id}
                  type="button"
                  className={cx(place.rect, styles.member)}
                  style={placed(spot)}
                  aria-label={member.name}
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
                </button>
              );
            })}
          </div>
          <span className={styles.dawn} aria-hidden="true" />

          <div className={cx(scene.box, styles.box, styles.sky)}>
            <div className={styles.head}>
              <h1
                id="hero-title"
                ref={title}
                className={styles.title}
                aria-label={[...greeting, ...HERO.title].join(' ')}
              >
                {[...greeting, ...HERO.title].map((word, index) => (
                  <Fragment key={word}>
                    <span
                      className={cx(styles.word, index < greeting.length && styles.greeting)}
                      aria-hidden="true"
                    >
                      <span className={styles.wordInner} style={vars({ '--i': String(index) })}>
                        {[...word].map((letter, at) => (
                          <span
                            key={`${letter}-${String(at)}`}
                            className={styles.letter}
                            data-letter=""
                          >
                            {letter}
                          </span>
                        ))}
                      </span>
                    </span>
                    <span className={BREAKS[index]}> </span>
                  </Fragment>
                ))}
              </h1>
              <p className={styles.pitch}>
                {HERO.pitch.map((sentence) => (
                  <Fragment key={sentence}>
                    <span className={styles.sentence}>{sentence}</span>{' '}
                  </Fragment>
                ))}
              </p>
            </div>
          </div>

          <div className={styles.go} data-hero-end="">
            <PlayKey
              label={signedIn || returning ? HERO.continue : HERO.play}
              className={styles.play}
              testId="site-hero-play"
            />
          </div>
        </div>
      </div>

      <div className={styles.under}>
        <div className={styles.words}>
          <p className={styles.turn}>{flat === null ? HERO.turn : rentLine(flat.rentIn)}</p>
          <p className={styles.lede}>
            {flat === null
              ? HERO.lede
              : `${HERO.back.day(flat.day, signedIn ? name : '')} ${flat.rentIn === 0 ? HERO.back.landlord : HERO.back.quiet}`}
          </p>
          {signedIn ? (
            <p className={styles.signedIn} data-testid="site-hero-signed-in">
              {HERO.signedInAs} <strong>{name}</strong>
            </p>
          ) : null}
        </div>
        <Spill />
      </div>
    </section>
  );
}
