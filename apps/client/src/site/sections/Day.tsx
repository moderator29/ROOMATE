/**
 * Ten in the morning: the rota on the fridge.
 *
 * How a day in the flat is meant to go, an hour to a line, with one real
 * figure from the game beside each and what happens instead under it. A
 * line of daylight runs down the side and its sun stays level with the
 * reader's eye: it is a sticky dot, so nothing here listens to the scroll.
 * Each hour arrives once, as it is reached, and its figure counts up.
 */

import { cx } from '../../ui/cx.ts';
import { DAY, DAY_FACTS, type DayHour } from '../copy/day.ts';
import { useInView } from '../useInView.ts';
import { SectionHead } from './SectionHead.tsx';
import styles from './day.module.css';
import shared from './sections.module.css';
import { useCount } from './useCount.ts';

function Hour({ hour }: { readonly hour: DayHour }): React.JSX.Element {
  const [ref, seen] = useInView<HTMLLIElement>('0px 0px -18% 0px');
  const count = useCount(seen ? hour.figure : 0);
  return (
    <li ref={ref} className={cx(styles.hour, seen && styles.on)}>
      <p className={styles.clock}>
        <time dateTime={hour.at}>{hour.at}</time>
      </p>
      <div className={styles.plan}>
        <h3>{hour.title}</h3>
        <p>{hour.plan}</p>
      </div>
      <p className={styles.figure}>
        <span ref={count} className={styles.value} aria-hidden="true" />
        <span className="site-visually-hidden">{hour.figure}</span>{' '}
        <span className={styles.unit}>{hour.unit}</span>
      </p>
      <p className={styles.really}>
        <span className={styles.tag}>{DAY.really}</span>
        {hour.really}
      </p>
    </li>
  );
}

export function Day(): React.JSX.Element {
  const [ref, seen] = useInView<HTMLParagraphElement>();
  const minutes = useCount(seen ? DAY_FACTS.dayMinutes : 0);
  return (
    <section
      id="s-day"
      className={cx(shared.section, shared.snow, styles.day)}
      aria-labelledby="day-title"
    >
      <div className={cx(shared.inner, styles.grid)}>
        <div className={styles.side}>
          <SectionHead id="day-title" title={DAY.title} lede={DAY.lede} className={styles.head} />
          <p ref={ref} className={cx(styles.length, seen && styles.on)}>
            <span ref={minutes} className={styles.minutes} aria-hidden="true" />
            <span className="site-visually-hidden">{DAY_FACTS.dayMinutes}</span>{' '}
            <span className={styles.lengthUnit}>{DAY.lengthUnit}</span>
          </p>
        </div>
        <div className={styles.rota}>
          <div className={styles.line} aria-hidden="true">
            <span className={styles.sun} />
          </div>
          <ol className={styles.hours} aria-label={DAY.rotaLabel}>
            {DAY.hours.map((hour) => (
              <Hour key={hour.id} hour={hour} />
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
