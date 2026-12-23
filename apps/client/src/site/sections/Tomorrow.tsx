/**
 * Nine at night: the wall calendar, and why anybody comes back.
 *
 * Once it is on the screen it tears its own pages off, from the first day to
 * the hundredth, and stops there. A touch stops it doing it by itself, and
 * tears one by hand; with less motion it only moves when it is pressed. The
 * days are the ones the game marks (`DAILY_STREAK`); `copy/story.test.ts`
 * holds the page to them.
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { vars } from '../../ui/style.ts';
import { TOMORROW } from '../copy/story.ts';
import { lessMotion, span } from '../day/useScene.ts';
import { CAST_CUT } from '../media/landingPictures.ts';
import scene from '../media/scene.module.css';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import styles from './tomorrow.module.css';

const LAST = TOMORROW.pages.length - 1;
/** Long enough to read a page, and how long it takes to come off. */
const READ_MS = 2300;
const TEAR_MS = 760;

export function Tomorrow(): React.JSX.Element {
  const calendar = useRef<HTMLButtonElement>(null);
  const sheets = useRef<(HTMLSpanElement | null)[]>([]);
  const [top, setTop] = useState(0);
  const [seen, setSeen] = useState(false);
  const [byHand, setByHand] = useState(false);
  const frame = useRef(0);

  /** Lays the block out with `torn` pages off it; a half is a page mid-tear. */
  const tear = useCallback((torn: number): void => {
    sheets.current.forEach((sheet, index) => {
      if (sheet === null) return;
      if (index > torn + 1) {
        sheet.style.visibility = 'hidden';
        return;
      }
      sheet.style.visibility = 'visible';
      if (index === LAST) return;
      /* The foot of the page lifts first, then the sheet comes off its binding. */
      const lift = span(torn, index + 0.12, index + 0.45);
      const off = span(torn, index + 0.34, index + 1);
      const side = index % 2 === 0 ? 1 : -1;
      sheet.style.transform =
        lift === 0
          ? 'none'
          : `translate3d(${(off * 40 * side).toFixed(2)}%, ${(off * off * 170).toFixed(2)}%, 0) rotate(${((lift * 3 + off * 36) * side).toFixed(2)}deg) rotateX(${(lift * 34 - off * 14).toFixed(2)}deg)`;
      sheet.style.visibility = off === 1 ? 'hidden' : 'visible';
    });
    setTop(Math.min(LAST, Math.floor(torn + 0.45)));
  }, []);

  /** From one page to the next. After the last, a new block is hung. */
  const turn = useCallback(
    (from: number): void => {
      window.cancelAnimationFrame(frame.current);
      if (from === LAST || lessMotion()) {
        tear(from === LAST ? 0 : from + 1);
        return;
      }
      const began = performance.now();
      const step = (now: number): void => {
        const share = Math.min(1, Math.max(0, (now - began) / TEAR_MS));
        tear(from + share);
        if (share < 1) frame.current = window.requestAnimationFrame(step);
      };
      frame.current = window.requestAnimationFrame(step);
    },
    [tear],
  );

  useEffect(() => {
    tear(0);
    const node = calendar.current;
    if (node === null) return;
    const watch = new IntersectionObserver(
      ([entry]) => {
        setSeen(entry?.isIntersecting ?? false);
      },
      { threshold: 0.6 },
    );
    watch.observe(node);
    return () => {
      watch.disconnect();
      window.cancelAnimationFrame(frame.current);
    };
  }, [tear]);

  useEffect(() => {
    if (!seen || byHand || top === LAST || lessMotion()) return;
    const wait = window.setTimeout(() => {
      turn(top);
    }, READ_MS);
    return () => {
      window.clearTimeout(wait);
    };
  }, [seen, byHand, top, turn]);

  const page = TOMORROW.pages[top];
  return (
    <section
      id="s-tomorrow"
      className={cx(shared.evening, styles.tomorrow)}
      aria-labelledby="tomorrow-title"
    >
      <div className={cx(scene.stage, styles.stage)} data-scene="">
        <div className={styles.words}>
          <SectionHead id="tomorrow-title" title={TOMORROW.title} className={styles.head} />
          <p className={styles.lede}>{TOMORROW.lede}</p>
          <ol className={styles.days} aria-label={TOMORROW.daysLabel}>
            {TOMORROW.pages.map((one) => (
              <li
                key={one.day}
                className={cx(page !== undefined && page.day >= one.day && styles.had)}
              >
                {one.day}
              </li>
            ))}
          </ol>
        </div>

        <button
          ref={calendar}
          type="button"
          className={styles.block}
          onPointerDown={() => {
            setByHand(true);
          }}
          onClick={() => {
            setByHand(true);
            turn(top);
          }}
          aria-label={TOMORROW.tear}
          data-testid="site-calendar"
        >
          {page === undefined ? null : (
            <span
              key={page.day}
              className={cx(styles.peek, top % 2 === 1 && styles.right)}
              aria-hidden="true"
            >
              <img src={CAST_CUT(page.who)} alt="" decoding="async" />
            </span>
          )}
          <span className={styles.shade} aria-hidden="true" />
          <span className={styles.binding} aria-hidden="true" />
          {TOMORROW.pages.map((one, index) => (
            <span
              key={one.day}
              ref={(node) => {
                sheets.current[index] = node;
              }}
              className={cx(styles.sheet, index === top && styles.now)}
              style={vars({ '--z': String(TOMORROW.pages.length - index) })}
              aria-hidden={index !== top}
            >
              <span className={styles.day}>{TOMORROW.day}</span>
              <span className={styles.number}>{one.day}</span>
              <span className={styles.line}>{one.line}</span>
            </span>
          ))}
        </button>
      </div>
    </section>
  );
}
