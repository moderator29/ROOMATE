/**
 * Seven in the morning again: the front door, from the inside.
 *
 * Two doors as big as the screen, numbered 1 and 4, open onto the street
 * the page began on. It is the same scene in the light of the next day, and
 * it has been your turn all along. The way in is where it was.
 */

import { useRef } from 'react';
import { cx } from '../../ui/cx.ts';
import { useSiteAccount } from '../account/siteAccount.ts';
import { FINAL } from '../copy/story.ts';
import { span, useScene } from '../day/useScene.ts';
import { HERO_CAST, HERO_FULL } from '../media/landingPictures.ts';
import scene from '../media/scene.module.css';
import { TwoWay } from '../media/TwoWay.tsx';
import { PlayKey } from '../PlayKey.tsx';
import { SnowHeap } from '../landing/SnowHeap.tsx';
import street from '../landing/hero.module.css';
import shared from './sections.module.css';
import styles from './final.module.css';

export function Final(): React.JSX.Element {
  const section = useRef<HTMLElement>(null);
  const left = useRef<HTMLSpanElement>(null);
  const right = useRef<HTMLSpanElement>(null);
  const outside = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const glare = useRef<HTMLSpanElement>(null);
  const signedIn = useSiteAccount((s) => s.status === 'signedIn');
  const openCard = useSiteAccount((s) => s.openCard);

  useScene(section, (p) => {
    const open = span(p, 0.06, 0.82);
    if (left.current !== null) {
      left.current.style.transform = `rotateY(${(open * -100).toFixed(2)}deg)`;
    }
    if (right.current !== null) {
      right.current.style.transform = `rotateY(${(open * 100).toFixed(2)}deg)`;
    }
    /* Out of the glare: the street first, then the line, then the way in. */
    if (glare.current !== null) glare.current.style.opacity = (1 - span(p, 0.2, 0.7)).toFixed(3);
    if (title.current !== null) {
      const up = span(p, 0.4, 0.86);
      title.current.style.transform = `translate3d(0, ${((1 - up) * 90).toFixed(2)}%, 0)`;
      title.current.style.opacity = up.toFixed(3);
    }
    if (words.current !== null) {
      const up = span(p, 0.62, 0.96);
      words.current.style.transform = `translate3d(0, ${((1 - up) * 40).toFixed(1)}px, 0)`;
      words.current.style.opacity = up.toFixed(3);
    }
    if (outside.current !== null) {
      outside.current.style.transform = `scale(${(1.12 - open * 0.12).toFixed(4)})`;
      outside.current.style.visibility = open === 0 ? 'hidden' : 'visible';
      outside.current.inert = open < 0.5;
    }
  });

  return (
    <section
      ref={section}
      id="s-final"
      className={cx(shared.sunrise, styles.final)}
      aria-labelledby="final-title"
    >
      <div className={cx(scene.stage, street.stage, styles.stage)} data-scene="">
        <div ref={outside} className={styles.outside}>
          <div className={cx(scene.box, street.box, street.street)}>
            <TwoWay picture={HERO_FULL} alt="" className={scene.picture} />
          </div>
          <span className={styles.light} aria-hidden="true" />
          <div className={cx(scene.box, street.box, street.sky)}>
            <h2 ref={title} id="final-title" className={street.title}>
              {FINAL.title}
            </h2>
          </div>
          <div className={cx(scene.box, street.box, street.front)}>
            <TwoWay picture={HERO_CAST} alt={FINAL.sceneLabel} className={scene.picture} />
          </div>
          <div className={cx(scene.box, street.box, street.near)}>
            <SnowHeap />
          </div>
          <span ref={glare} className={styles.glare} aria-hidden="true" />
          <div ref={words} className={cx(street.words, styles.words)}>
            <p className={street.turn}>{FINAL.turn}</p>
            <p className={cx(street.lede, styles.lede)}>{FINAL.lede}</p>
            <div className={cx(street.go, styles.keys)}>
              <PlayKey
                label={FINAL.play}
                className={cx(street.play, styles.play)}
                testId="site-final-play"
              />
              {signedIn ? null : (
                <button
                  type="button"
                  className={cx(shared.ghostKey, styles.create)}
                  onClick={() => {
                    openCard('signup');
                  }}
                  data-testid="site-final-create"
                >
                  {FINAL.create}
                </button>
              )}
            </div>
          </div>
        </div>
        <span ref={left} className={styles.left} aria-hidden="true">
          <i className={styles.lamp} />
          <i className={styles.handle} />
          <b>1</b>
        </span>
        <span ref={right} className={styles.right} aria-hidden="true">
          <i className={styles.lamp} />
          <i className={styles.handle} />
          <i className={styles.letters} />
          <b>4</b>
        </span>
      </div>
    </section>
  );
}
