/**
 * Ten in the morning: the rota, and the fridge it hangs on.
 *
 * The section is the flat's fridge, drawn taller than the screen. The top
 * door has the title; the long one has the rota, an hour to a line with one
 * real figure from the game in each; and as each hour is reached a flatmate
 * slaps a note over the plan and crosses it out. The bottom door opens
 * (`Fridge.tsx`). A patch of window light crosses the doors as the reader
 * goes down the day. The kitchen round it is dim (`Kitchen.tsx`). It is all page art: no picture of the game is used.
 */

import { cx } from '../../ui/cx.ts';
import { vars } from '../../ui/style.ts';
import { Crown } from '../brand/Crown.tsx';
import { DAY, DAY_FACTS, WRITERS, type DayHour } from '../copy/day.ts';
import { useInView } from '../useInView.ts';
import { Fridge } from './Fridge.tsx';
import { Floor, OnTop } from './Kitchen.tsx';
import { Paw } from './Paw.tsx';
import { SectionHead } from './SectionHead.tsx';
import styles from './day.module.css';
import shared from './sections.module.css';

function Hour({ hour }: { readonly hour: DayHour }): React.JSX.Element {
  const [ref, seen] = useInView<HTMLLIElement>('0px 0px -34% 0px');
  return (
    <li ref={ref} className={cx(styles.hour, seen && styles.on)}>
      <p className={styles.clock}>
        <time dateTime={hour.at}>{hour.at}</time>
      </p>
      <div className={styles.plan}>
        <h3>
          <span className={styles.struck}>{hour.title}</span>
        </h3>
        <p>{hour.plan}</p>
      </div>
      <p className={styles.figure}>
        <span className={styles.value}>
          {hour.figure}
          <svg
            className={styles.ring}
            viewBox="0 0 100 60"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path d="M70 6C38-1 5 9 4 31c-1 20 28 27 52 25 25-2 42-13 40-29C94 10 66 2 34 8" />
          </svg>
        </span>{' '}
        <span className={styles.unit}>{hour.unit}</span>
      </p>
      <p className={cx(styles.note, styles[hour.by])}>
        <span className="site-visually-hidden">{DAY.noteFrom(WRITERS[hour.by])} </span>
        <span className={styles.said}>{hour.note}</span>
        <span className={styles.signed} aria-hidden="true">
          <Paw className={styles.paw} />
          {WRITERS[hour.by]}
        </span>
      </p>
    </li>
  );
}

export function Day(): React.JSX.Element {
  const [ref, seen] = useInView<HTMLParagraphElement>();
  return (
    <section
      id="s-day"
      className={cx(shared.section, shared.snow, styles.day)}
      aria-labelledby="day-title"
    >
      <div className={styles.fridge}>
        <OnTop />
        <div className={cx(styles.door, styles.top)}>
          <div className={styles.side}>
            <SectionHead id="day-title" title={DAY.title} lede={DAY.lede} className={styles.head} />
            <p ref={ref} className={cx(styles.length, seen && styles.on)}>
              <span className="site-visually-hidden">{DAY_FACTS.dayMinutes}</span>
              <span className={styles.minutes} aria-hidden="true">
                {[...String(DAY_FACTS.dayMinutes)].map((digit, index) => (
                  <span key={index} style={vars({ '--i': String(index) })}>
                    {digit}
                  </span>
                ))}
              </span>{' '}
              <span className={styles.lengthUnit}>{DAY.lengthUnit}</span>
            </p>
          </div>
          <span className={styles.prints} aria-hidden="true">
            <Paw />
            <Paw />
            <Paw />
          </span>
          <span className={styles.handle} aria-hidden="true" />
        </div>
        <div className={cx(styles.door, styles.long)}>
          <span className={styles.light} aria-hidden="true" />
          <span className={styles.handle} aria-hidden="true" />
          <div className={styles.paper}>
            <span className={styles.crown} aria-hidden="true">
              <Crown size={46} />
            </span>
            <span className={styles.number} aria-hidden="true">
              3B
            </span>
            <p className={styles.sheet}>{DAY.sheet}</p>
            <p className={styles.rules}>{DAY.rules}</p>
            <ol className={styles.hours} aria-label={DAY.rotaLabel}>
              {DAY.hours.map((hour) => (
                <Hour key={hour.id} hour={hour} />
              ))}
            </ol>
          </div>
        </div>
        <Fridge />
      </div>
      <Floor />
    </section>
  );
}
