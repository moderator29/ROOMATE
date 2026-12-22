/**
 * Seven in the morning on Market Row.
 *
 * The greeting is set across the whole street, over the sky and behind the
 * flatmates' ears: the street with the four in it is one photograph, the four
 * are cut from that same photograph, and the words go between. The greeting and the light are the visitor's
 * own hour; somebody with a flat is told when its rent is due (`hello.ts`). Tap a flatmate and it says where it was. As the
 * page leaves, the street comes closer and the words sink behind it.
 */

import { useEffect, useRef, useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { vars } from '../../ui/style.ts';
import { HERO } from '../copy/landing.ts';
import { useSiteAccount } from '../account/siteAccount.ts';
import { lessMotion, useScene } from '../day/useScene.ts';
import { CAST_CUT, HERO_FULL, HERO_SCENE, HERO_SPOTS } from '../media/landingPictures.ts';
import { placed } from '../media/place.ts';
import place from '../media/place.module.css';
import scene from '../media/scene.module.css';
import { TwoWay } from '../media/TwoWay.tsx';
import { PlayKey } from '../PlayKey.tsx';
import { hello } from './hello.ts';
import { HeroCast } from './HeroCast.tsx';
import { loosen } from './looseLetters.ts';
import { Snowfall } from './Snowfall.tsx';
import { SnowHeap } from './SnowHeap.tsx';
import { SnowTrail } from './SnowTrail.tsx';
import styles from './hero.module.css';

function rentLine(days: number): string {
  if (days === 0) return HERO.back.today;
  return days === 1 ? HERO.back.tomorrow : HERO.back.inDays(days);
}

export function Hero(): React.JSX.Element {
  const signedIn = useSiteAccount((s) => s.status === 'signedIn');
  const name = useSiteAccount((s) => s.name);
  const returning = useSiteAccount((s) => s.returning);
  const { look, flat } = hello();
  const headline = HERO.hours[look];
  const [talking, setTalking] = useState<string | null>(null);
  const [landed, setLanded] = useState(lessMotion);
  const section = useRef<HTMLElement>(null);
  const back = useRef<HTMLDivElement>(null);
  const front = useRef<HTMLDivElement>(null);
  const heap = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);

  useScene(
    section,
    (p) => {
      const near = `scale(${(1 + p * 0.14).toFixed(4)})`;
      if (back.current !== null) back.current.style.transform = near;
      if (front.current !== null) front.current.style.transform = near;
      if (heap.current !== null) heap.current.style.transform = near;
      if (title.current !== null) {
        title.current.style.transform = `translate3d(0, ${(p * 60).toFixed(2)}%, 0)`;
      }
    },
    0,
  );

  /* A mouse looks a little way round the raccoons: the street moves less than they do. */
  useEffect(() => {
    const node = section.current;
    if (node === null || lessMotion() || !window.matchMedia('(pointer: fine)').matches) return;
    const look = (event: PointerEvent): void => {
      const x = event.clientX / window.innerWidth - 0.5;
      const y = event.clientY / window.innerHeight - 0.5;
      node.style.setProperty('--look-x', x.toFixed(3));
      node.style.setProperty('--look-y', y.toFixed(3));
    };
    node.addEventListener('pointermove', look, { passive: true });
    return () => {
      node.removeEventListener('pointermove', look);
    };
  }, []);

  /* The letters can be pushed about. */
  useEffect(() => {
    if (section.current === null || title.current === null || lessMotion()) return;
    return loosen(section.current, title.current);
  }, []);

  return (
    <section
      ref={section}
      className={styles.hero}
      id="top"
      aria-labelledby="hero-title"
      data-testid="site-hero"
    >
      <div className={cx(scene.stage, styles.stage)} data-scene="" data-look={look}>
        <div ref={back} className={cx(scene.box, styles.box, styles.street)}>
          <TwoWay picture={HERO_SCENE} alt="" className={scene.picture} first />
          <TwoWay
            picture={HERO_FULL}
            alt=""
            className={cx(scene.picture, styles.landed, !landed && styles.unlanded)}
            first
          />
          {flat?.rentIn === 0 ? (
            <img
              className={styles.landlord}
              src={CAST_CUT('landlord')}
              alt=""
              width={768}
              height={1114}
              decoding="async"
              data-testid="site-hero-landlord"
            />
          ) : null}
        </div>
        <span className={styles.dawn} aria-hidden="true" />

        <div className={cx(scene.box, styles.box, styles.sky)}>
          <h1 id="hero-title" ref={title} className={styles.title} aria-label={headline.join(' ')}>
            {headline.map((word, index) => (
              <span key={word} className={styles.word} aria-hidden="true">
                <span className={styles.wordInner} style={vars({ '--i': String(index) })}>
                  {[...word].map((letter, place) => (
                    <span
                      key={`${letter}-${String(place)}`}
                      className={styles.letter}
                      data-letter=""
                    >
                      {letter}
                    </span>
                  ))}
                </span>
              </span>
            ))}
          </h1>
        </div>

        <div
          ref={front}
          className={cx(scene.box, styles.box, styles.front)}
          role="group"
          aria-label={HERO.castLabel}
        >
          <HeroCast
            onLanded={() => {
              setLanded(true);
            }}
          />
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

        <div ref={heap} className={cx(scene.box, styles.box, styles.near)}>
          <SnowHeap />
        </div>

        <SnowTrail />
        <Snowfall />

        <div className={styles.words}>
          <p className={styles.turn}>{flat === null ? HERO.turn : rentLine(flat.rentIn)}</p>
          <p className={styles.lede}>
            {flat === null
              ? HERO.lede
              : `${HERO.back.day(flat.day, signedIn ? name : '')} ${flat.rentIn === 0 ? HERO.back.landlord : HERO.back.quiet}`}
          </p>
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
