/**
 * The dock: what time it is on the page, a day you can drag, and Play.
 *
 * It comes up once the hero's own Play key has gone and never leaves the
 * thumb's reach. The day is a native range input over the drawing, so it is
 * dragged with a finger, a mouse or the arrow keys; dragging it runs the
 * page through its hours.
 */

import { useEffect, useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { vars } from '../../ui/style.ts';
import { useSiteAccount } from '../account/siteAccount.ts';
import { NAV, STOPS } from '../copy/landing.ts';
import { PlayKey } from '../PlayKey.tsx';
import { clockText, DAY_END, DAY_START, goToTime, startDay, useDay } from './dayClock.ts';
import styles from './dayDock.module.css';

const LENGTH = DAY_END - DAY_START;

export function DayDock(): React.JSX.Element {
  const minutes = useDay((s) => s.minutes);
  const stop = useDay((s) => s.stop);
  const again = useSiteAccount((s) => s.status === 'signedIn' || s.returning);
  const [up, setUp] = useState(false);

  useEffect(startDay, []);

  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => {
      setUp(entry !== undefined && !entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    const hero = document.getElementById('top');
    const mark = hero?.querySelector('[data-hero-end]');
    if (mark !== null && mark !== undefined) watch.observe(mark);
    return () => {
      watch.disconnect();
    };
  }, []);

  const label = STOPS.find((item) => item.id === stop)?.label ?? '';
  return (
    <div
      className={cx(styles.dock, up && styles.up)}
      inert={!up}
      role="region"
      aria-label={NAV.dock}
      data-testid="site-dock"
    >
      <p className={styles.now}>
        <time className={styles.clock}>{clockText(minutes)}</time>
        <span className={styles.where}>{label}</span>
      </p>
      <div
        className={styles.day}
        style={vars({ '--at': ((minutes - DAY_START) / LENGTH).toFixed(4) })}
      >
        <span className={styles.line} aria-hidden="true">
          {STOPS.map((item) => (
            <i
              key={item.id}
              style={vars({ '--at': ((item.at - DAY_START) / LENGTH).toFixed(4) })}
            />
          ))}
        </span>
        <span className={styles.sun} aria-hidden="true" />
        <input
          type="range"
          className={styles.range}
          min={DAY_START}
          max={DAY_END}
          step={5}
          value={minutes}
          aria-label={NAV.dial}
          aria-valuetext={`${clockText(minutes)}, ${label}`}
          onChange={(event) => {
            goToTime(Number(event.target.value));
          }}
          data-testid="site-dial"
        />
      </div>
      <PlayKey
        label={again ? NAV.continue : NAV.play}
        size="compact"
        className={styles.play}
        testId="site-dock-play"
      />
    </div>
  );
}
