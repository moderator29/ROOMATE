/**
 * The dock: what time it is on the page, a day you can drag, and Play.
 *
 * While the hero's own Play key is on screen it says good morning; when that
 * one has gone, a key of its own takes the greeting's place. The day is a native range input over
 * the drawing, so a finger, a mouse or the arrow keys run the page through
 * its hours. Pressing the time opens the timetable. On a wide screen it lies
 * folded over the hero, and the first touch only unfolds it.
 */

import { useEffect, useRef, useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { vars } from '../../ui/style.ts';
import { useSiteAccount } from '../account/siteAccount.ts';
import { HERO, NAV, STOPS } from '../copy/landing.ts';
import { useHello } from '../landing/hello.ts';
import { setMenu } from '../landing/menuStore.ts';
import { PlayKey } from '../PlayKey.tsx';
import { clockText, DAY_END, DAY_START, goToStop, goToTime, startDay, useDay } from './dayClock.ts';
import { useLastKey } from './keyStore.ts';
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

/** Where `dayDock.module.css` folds the slab, on a screen that is touched. */
const FOLDS_FOR_TOUCH = '(min-aspect-ratio: 1/1) and (hover: none)';

export function DayDock(): React.JSX.Element {
  const minutes = useDay((s) => s.minutes);
  const stop = useDay((s) => s.stop);
  const again = useSiteAccount((s) => s.status === 'signedIn' || s.returning);
  const [past, setPast] = useState(false);
  const last = useLastKey((s) => s.shown);
  const up = past && !last;

  useEffect(startDay, []);

  useEffect(() => {
    const watch = new IntersectionObserver(([entry]) => {
      setPast(entry !== undefined && !entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    const hero = document.getElementById('top');
    const mark = hero?.querySelector('[data-hero-end]');
    if (mark !== null && mark !== undefined) watch.observe(mark);
    return () => {
      watch.disconnect();
    };
  }, []);

  /* At the very top the page has not begun: it is still the visitor's own hour. */
  const look = useHello((s) => s.look);
  const theirs = useHello((s) => s.minutes);
  const own = minutes === DAY_START && look !== 'morning';
  const time = clockText(own ? theirs : minutes);
  const label = own
    ? HERO.hours[look].join(' ').replace('.', '')
    : (STOPS.find((item) => item.id === stop)?.label ?? '');
  const dock = useRef<HTMLDivElement>(null);
  /** Unfolded by a touch, which has no pointer to hover with. */
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const fold = (event: PointerEvent): void => {
      if (event.target instanceof Node && dock.current?.contains(event.target)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', fold);
    return () => {
      document.removeEventListener('pointerdown', fold);
    };
  }, [open]);

  return (
    <div
      ref={dock}
      onClickCapture={(event) => {
        /* A key press has no `detail`, and has opened it by its focus already. */
        if (up || open || event.detail === 0 || !window.matchMedia(FOLDS_FOR_TOUCH).matches) return;
        event.preventDefault();
        event.stopPropagation();
        setOpen(true);
      }}
      className={cx(
        styles.dock,
        open && styles.open,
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
        aria-label={`${NAV.menu}. ${time}, ${label}`}
        onClick={() => {
          setMenu(true);
        }}
        data-testid="site-dock-menu"
      >
        <time className={styles.clock}>{time}</time>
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
          aria-valuetext={`${time}, ${label}`}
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
      <div className={styles.slot}>
        <span className={styles.greeting} aria-hidden={up}>
          {HERO.hours[look].join(' ')}
        </span>
        <div className={styles.go} inert={!up}>
          <PlayKey label={again ? NAV.continue : NAV.play} size="compact" testId="site-dock-play" />
        </div>
      </div>
    </div>
  );
}
