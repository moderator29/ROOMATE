/**
 * Nine at night: the wall calendar, and why anybody comes back.
 *
 * Scrolling tears the pages off, from the first day to the hundredth. The
 * days that pay are the game's own (`DAILY_STREAK`); `copy/story.test.ts`
 * holds the page to them. Pressing the calendar tears one page by hand.
 */

import { useRef, useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { vars } from '../../ui/style.ts';
import { TOMORROW } from '../copy/story.ts';
import { lessMotion, span, useScene } from '../day/useScene.ts';
import { CAST_CUT } from '../media/landingPictures.ts';
import scene from '../media/scene.module.css';
import { SectionHead } from './SectionHead.tsx';
import shared from './sections.module.css';
import styles from './tomorrow.module.css';

const LAST = TOMORROW.pages.length - 1;
/** The share of the scroll the pages use; the last one is left to be read. */
const TEARS = 0.92;

export function Tomorrow(): React.JSX.Element {
  const section = useRef<HTMLElement>(null);
  const sheets = useRef<(HTMLSpanElement | null)[]>([]);
  const [top, setTop] = useState(0);

  /** Lays the block out with `torn` pages off it; a half is a page mid-tear. */
  const tear = (torn: number): void => {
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
  };

  useScene(
    section,
    (p) => {
      tear(Math.min(1, p / TEARS) * LAST);
    },
    0,
  );

  const next = (): void => {
    const to = top === LAST ? 0 : top + 1;
    const node = section.current;
    if (node === null) return;
    if (lessMotion()) {
      tear(to);
      return;
    }
    const box = node.getBoundingClientRect();
    const room = box.height - window.innerHeight;
    window.scrollTo({
      top: box.top + window.scrollY + (to / LAST) * TEARS * room,
      behavior: 'smooth',
    });
  };

  const page = TOMORROW.pages[top];
  return (
    <section
      ref={section}
      id="s-tomorrow"
      className={cx(shared.evening, styles.tomorrow)}
      aria-labelledby="tomorrow-title"
    >
      <div className={cx(scene.stage, styles.stage)} data-scene="">
        <div className={styles.words}>
          <SectionHead id="tomorrow-title" title={TOMORROW.title} className={styles.head} />
          <p className={styles.lede}>{TOMORROW.lede}</p>
          <ul className={styles.paid} aria-label={TOMORROW.paidLabel}>
            {TOMORROW.pages
              .filter((one) => one.coins !== null)
              .map((one) => (
                <li
                  key={one.day}
                  className={cx(page !== undefined && page.day >= one.day && styles.had)}
                >
                  <b>{one.coins}</b>
                  <span>{TOMORROW.after(one.day)}</span>
                </li>
              ))}
          </ul>
        </div>

        <button
          type="button"
          className={styles.block}
          onClick={next}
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
              {one.coins === null ? null : (
                <span className={styles.coins}>
                  <b>{one.coins}</b> {TOMORROW.coins}
                </span>
              )}
            </span>
          ))}
        </button>
      </div>
    </section>
  );
}
