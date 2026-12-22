/**
 * The dock: what time it is on the page, a day you can drag, and Play.
 *
 * It is small while the hero's own Play key is on screen, and grows a key
 * of its own when that one has gone. The day is a native range input over
 * the drawing, so a finger, a mouse or the arrow keys run the page through
 * its hours. Pressing the time opens the timetable.
 */

import { useEffect, useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { vars } from '../../ui/style.ts';
import { useSiteAccount } from '../account/siteAccount.ts';
import { NAV, STOPS } from '../copy/landing.ts';
import { setMenu } from '../landing/menuStore.ts';
import { PlayKey } from '../PlayKey.tsx';
import { clockText, DAY_END, DAY_START, goToStop, goToTime, startDay, useDay } from './dayClock.ts';
import styles from './dayDock.module.css';

const LENGTH = DAY_END - DAY_START;
/** Between these the page is dark, so the dock turns light. */
const DARK = 19 * 60 + 30;
const LIGHT = 30 * 60 + 30;

/** An arrow is a whole stop: five minutes at a time would take all day. */
const WAYS: ReadonlyMap<string, 1 | -1> = new Map([
  ['ArrowRight', 1],
  ['ArrowUp', 1],
  ['ArrowLeft', -1],
  ['ArrowDown', -1],
]);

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
      className={cx(
        styles.dock,
        up && styles.up,
        minutes >= DARK && minutes < LIGHT && styles.night,
      )}
      role="region"
      aria-label={NAV.dock}
      data-testid="site-dock"
    >
      <button
        type="button"
        className={styles.now}
        aria-haspopup="dialog"
        aria-label={`${NAV.menu}. ${clockText(minutes)}, ${label}`}
        onClick={() => {
          setMenu(true);
        }}
        data-testid="site-dock-menu"
      >
        <time className={styles.clock}>{clockText(minutes)}</time>
        <span className={styles.where}>{label}</span>
      </button>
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
          onKeyDown={(event) => {
            const way = WAYS.get(event.key);
            if (way === undefined) return;
            event.preventDefault();
            goToStop(way);
          }}
          onChange={(event) => {
            goToTime(Number(event.target.value));
          }}
          data-testid="site-dial"
        />
      </div>
      <div className={styles.go} inert={!up}>
        <PlayKey label={again ? NAV.continue : NAV.play} size="compact" testId="site-dock-play" />
      </div>
    </div>
  );
}
