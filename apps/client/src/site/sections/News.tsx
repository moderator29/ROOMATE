/**
 * Ten at night: the news, as headlines across the whole page. One is open
 * at a time (`name` makes the browser keep it that way) and shows its
 * picture. Real notes from the studio's own log, newest first.
 */

import { NEWS } from '../copy/story.ts';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import styles from './news.module.css';

export function News(): React.JSX.Element {
  return (
    <section id="s-news" className={shared.section} aria-labelledby="news-title">
      <div className={shared.inner}>
        <SectionHead id="news-title" title={NEWS.title} />
        {NEWS.items.map((item, index) => (
          <details key={item.id} name="news" className={styles.item} open={index === 0}>
            <summary className={styles.headline}>
              <h3 className={styles.title}>{item.title}</h3>
              <time className={styles.date} dateTime={item.dateTime}>
                {item.date}
              </time>
            </summary>
            <div className={styles.story}>
              <img src={item.image} alt="" loading="lazy" decoding="async" />
              <p>{item.body}</p>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
