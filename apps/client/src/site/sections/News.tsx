/**
 * Ten at night: the stairwell of No. 14, cut in half like a doll's house.
 *
 * One story to a landing, the newest on the top floor, and what somebody
 * from 3B said about it on the way past. The stairs are on a timer, so each
 * landing's lamp comes on as it is reached and stays on. On a desk every floor
 * is as wide as the page, the flights cross it one way and then the other, and
 * the rest of the building gets on with its evening (`StairLife.tsx`). It is
 * all page art: no picture of the game is used, and the words need none of it.
 */

import { cx } from '../../ui/cx.ts';
import { vars } from '../../ui/style.ts';
import { WRITERS } from '../copy/day.ts';
import { NEWS, type NewsItem } from '../copy/story.ts';
import { useInView } from '../useInView.ts';
import { Paw } from './Paw.tsx';
import { SectionHead } from './SectionHead.tsx';
import { Flight } from './Flights.tsx';
import { Cat, StairLife } from './StairLife.tsx';
import { Bike, Letterboxes, Lift, StairThing } from './StairThings.tsx';
import styles from './news.module.css';
import shared from './sections.module.css';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function isFresh(dateTime: string): boolean {
  const age = Date.now() - Date.parse(dateTime);
  return age >= 0 && age < WEEK_MS;
}

function Landing({
  item,
  index,
}: {
  readonly item: NewsItem;
  readonly index: number;
}): React.JSX.Element {
  const [ref, seen] = useInView<HTMLLIElement>('0px 0px -30% 0px');
  return (
    <li
      ref={ref}
      className={cx(styles.landing, seen && styles.on)}
      style={vars({ '--i': String(index) })}
    >
      <span className={styles.lamp} aria-hidden="true" />
      <span className={styles.floor} aria-hidden="true">
        {item.floor}
      </span>
      <div className={styles.words}>
        <h3 className={styles.title}>{item.title}</h3>
        <time className={styles.date} dateTime={item.dateTime}>
          {isFresh(item.dateTime) ? <b>{NEWS.fresh}</b> : null}
          {item.date}
        </time>
        <p className={styles.body}>{item.body}</p>
        <p className={styles.said}>
          {`“${item.said}”`}
          <span className={styles.by}>
            <Paw className={styles.paw} />
            {WRITERS[item.by]}
          </span>
        </p>
      </div>
      <div className={styles.thing} aria-hidden="true">
        <StairThing id={item.id} />
      </div>
      <span className={styles.slab} aria-hidden="true" />
      <StairLife id={item.id} />
      <Flight>{index === 0 ? <Cat /> : null}</Flight>
    </li>
  );
}

export function News(): React.JSX.Element {
  return (
    <section id="s-news" className={cx(shared.section, styles.news)} aria-labelledby="news-title">
      <div className={styles.stairs}>
        <SectionHead id="news-title" title={NEWS.title} lede={NEWS.lede} className={styles.head} />
        <ol className={styles.landings}>
          {(NEWS.items as readonly NewsItem[]).map((item, index) => (
            <Landing key={item.id} item={item} index={index} />
          ))}
        </ol>
        <div className={styles.under} aria-hidden="true">
          <Lift label={NEWS.lift} />
          <Letterboxes label={NEWS.post} />
          <Bike />
        </div>
      </div>
    </section>
  );
}
