/**
 * What ROOMATE is, why it is made and where it is going, told as three
 * short chapters rather than a mission statement, then the motto as a
 * banner with its twist.
 */

import { Crown } from '../brand/Crown.tsx';
import { Flourish } from '../brand/Flourish.tsx';
import { GAME } from '../copy/sections.ts';
import { useInView } from '../useInView.ts';
import { cx } from '../../ui/cx.ts';
import { Reveal } from './Reveal.tsx';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import styles from './theGame.module.css';

export function TheGame(): React.JSX.Element {
  const [mottoRef, mottoSeen] = useInView<HTMLDivElement>();
  const [first, second] = GAME.motto.split('. ');
  return (
    <section id="s-game" className={shared.section} aria-labelledby="game-title">
      <div className={cx(shared.inner, styles.grid)}>
        <SectionHead
          id="game-title"
          number={GAME.number}
          kicker={GAME.kicker}
          title={GAME.title}
          lede={GAME.lede}
        />
        <Reveal as="ol" className={styles.chapters}>
          {GAME.chapters.map((chapter, index) => (
            <li
              key={chapter.id}
              className={styles.chapter}
              style={{ '--i': index } as React.CSSProperties}
            >
              <span className={styles.chapterLabel}>{chapter.label}</span>
              <h3 className={styles.chapterTitle}>{chapter.title}</h3>
              <p className={styles.chapterBody}>{chapter.body}</p>
            </li>
          ))}
        </Reveal>
      </div>

      <div ref={mottoRef} className={cx(styles.motto, mottoSeen && styles.mottoShown)}>
        <Crown size={220} tone="gold" className={styles.watermark} />
        <p className={styles.mottoLine}>
          <span className={styles.mottoHalf}>{first}.</span>{' '}
          <span className={cx(styles.mottoHalf, styles.mottoGold)}>{second}</span>
        </p>
        <Flourish kind="rule" className={styles.mottoRule} />
        <p className={styles.mottoBody}>{GAME.mottoBody}</p>
      </div>
    </section>
  );
}
