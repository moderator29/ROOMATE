/**
 * News from the studio: real development notes from the studio's own log,
 * newest first, the latest one large. Each card carries its date.
 */

import { cx } from '../../ui/cx.ts';
import { NEWS } from '../copy/sections.ts';
import { Reveal } from './Reveal.tsx';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import styles from './news.module.css';

export function News(): React.JSX.Element {
  return (
    <section id="s-news" className={shared.section} aria-labelledby="news-title">
      <div className={shared.inner}>
        <SectionHead
          id="news-title"
          number={NEWS.number}
          kicker={NEWS.kicker}
          title={NEWS.title}
          lede={NEWS.lede}
        />
        <Reveal as="ul" className={styles.grid}>
          {NEWS.items.map((item, index) => (
            <li
              key={item.id}
              className={cx(styles.card, index === 0 && styles.lead)}
              style={{ '--i': index } as React.CSSProperties}
            >
              <article className={styles.article}>
                <div className={styles.picture}>
                  <img src={item.image} alt="" loading="lazy" decoding="async" />
                </div>
                <div className={styles.words}>
                  <p className={styles.meta}>
                    <span className={styles.tag}>{item.tag}</span>
                    <time dateTime={item.dateTime}>{item.date}</time>
                  </p>
                  <h3 className={styles.title}>{item.title}</h3>
                  <p className={styles.body}>{item.body}</p>
                </div>
              </article>
            </li>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
