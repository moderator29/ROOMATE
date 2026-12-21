/**
 * Seven in the morning again: the door of No. 14.
 *
 * Two doors with the number on them open as they are reached, and whoever
 * is on the other side is already looking at you. It is where the page
 * began, a day later, and the only thing left is Play.
 */

import { useRef } from 'react';
import { cx } from '../../ui/cx.ts';
import { useSiteAccount } from '../account/siteAccount.ts';
import { FINAL } from '../copy/story.ts';
import { span, useScene } from '../day/useScene.ts';
import { DOOR } from '../media/landingPictures.ts';
import { TwoWay } from '../media/TwoWay.tsx';
import { PlayKey } from '../PlayKey.tsx';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import styles from './final.module.css';

export function Final(): React.JSX.Element {
  const section = useRef<HTMLElement>(null);
  const left = useRef<HTMLSpanElement>(null);
  const right = useRef<HTMLSpanElement>(null);
  const signedIn = useSiteAccount((s) => s.status === 'signedIn');
  const openCard = useSiteAccount((s) => s.openCard);

  useScene(section, (p) => {
    const turn = span(p, 0.05, 0.8) * 104;
    if (left.current !== null) left.current.style.transform = `rotateY(${(-turn).toFixed(2)}deg)`;
    if (right.current !== null) right.current.style.transform = `rotateY(${turn.toFixed(2)}deg)`;
  });

  return (
    <section
      ref={section}
      id="s-final"
      className={cx(shared.sunrise, styles.final)}
      aria-labelledby="final-title"
    >
      <div className={styles.stage}>
        <div className={styles.words}>
          <SectionHead
            id="final-title"
            title={FINAL.title}
            lede={FINAL.lede}
            className={styles.head}
          />
          <div className={styles.keys}>
            <PlayKey label={FINAL.play} className={styles.play} testId="site-final-play" />
            {signedIn ? null : (
              <button
                type="button"
                className={shared.ghostKey}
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
        <div className={styles.doorway}>
          <TwoWay picture={DOOR} alt={FINAL.sceneLabel} className={styles.picture} />
          <span ref={left} className={styles.left} aria-hidden="true">
            <b>1</b>
          </span>
          <span ref={right} className={styles.right} aria-hidden="true">
            <b>4</b>
          </span>
        </div>
      </div>
    </section>
  );
}
