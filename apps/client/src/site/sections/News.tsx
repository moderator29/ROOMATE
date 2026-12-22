/**
 * Ten at night: the news, as headlines across the whole page. One is open
 * at a time (`name` makes the browser keep it that way) and shows its
 * picture. Real notes from the studio's own log, newest first.
 */

import { NEWS, type NewsItem } from '../copy/story.ts';
import { cx } from '../../ui/cx.ts';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import styles from './news.module.css';

/** Where the open story's picture fills the right of the screen (`news.module.css`). */
const DESK =
  '(min-width: 1000px) and (min-aspect-ratio: 1/1), (min-width: 640px) and (max-height: 560px)';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function isFresh(dateTime: string): boolean {
  const age = Date.now() - Date.parse(dateTime);
  return age >= 0 && age < WEEK_MS;
}

export function News(): React.JSX.Element {
  return (
    <section id="s-news" className={cx(shared.section, styles.news)} aria-labelledby="news-title">
      <div className={cx(shared.inner, styles.inner)}>
        <SectionHead id="news-title" title={NEWS.title} />
        {(NEWS.items as readonly NewsItem[]).map((item, index) => (
          <details key={item.id} name="news" className={styles.item} open={index === 0}>
            <summary className={styles.headline}>
              <h3 className={styles.title}>{item.title}</h3>
              <time className={styles.date} dateTime={item.dateTime}>
                {isFresh(item.dateTime) ? <b>{NEWS.fresh}</b> : null}
                {item.date}
              </time>
            </summary>
            <div className={styles.story}>
              <picture>
                {item.tall === undefined ? null : <source media={DESK} srcSet={item.tall} />}
                <img src={item.image} alt="" loading="lazy" decoding="async" />
              </picture>
              <p>{item.body}</p>
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}
