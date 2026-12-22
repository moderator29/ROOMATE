/**
 * The bottom door of the fridge on the rota page. It says not to open it.
 *
 * Pressing it swings the door off its seal; the light comes on over a shelf
 * of labelled tubs and one pot with your name on. Then a paw comes in from
 * the side and takes the pot. It happens once: open it again and the shelf
 * is as they left it. Everything here is drawn.
 */

import { useEffect, useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { FRIDGE, WRITERS } from '../copy/day.ts';
import { lessMotion } from '../day/useScene.ts';
import { Paw } from './Paw.tsx';
import styles from './fridge.module.css';

/** From the press to the pot being gone; the paw's own film in the stylesheet ends with it. */
const TAKEN_MS = 3400;

/** Hers. A narrow fridge shows the first four. */
const TUBS = [0, 1, 2, 3, 4, 5, 6, 7] as const;

export function Fridge(): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [taken, setTaken] = useState(false);
  /** Opened at least once, so there is something to swing shut. */
  const [used, setUsed] = useState(false);

  useEffect(() => {
    if (!open || taken) return;
    const wait = window.setTimeout(
      () => {
        setTaken(true);
      },
      lessMotion() ? 0 : TAKEN_MS,
    );
    return () => {
      window.clearTimeout(wait);
    };
  }, [open, taken]);

  return (
    <div className={cx(styles.fridge, open ? styles.open : used && styles.shut)}>
      <div className={styles.inside} role="group" aria-label={FRIDGE.insideLabel} inert={!open}>
        <span className={styles.lamp} aria-hidden="true" />
        <div className={styles.shelf}>
          <span className={styles.row}>
            {TUBS.map((tub) => (
              <span key={tub} className={styles.tub}>
                <b>{FRIDGE.tub}</b>
              </span>
            ))}
          </span>
          <span className={styles.edge}>{WRITERS.bosslady}</span>
        </div>
        <div className={styles.shelf}>
          <span className={styles.row}>
            <span className={cx(styles.tub, styles.stolen)}>
              <b>{FRIDGE.stolenTub}</b>
            </span>
            <span className={styles.place}>
              {taken ? null : (
                <span className={styles.pot}>
                  <b>{FRIDGE.yours}</b>
                </span>
              )}
              {open && !taken ? <Arm /> : null}
            </span>
          </span>
          <span className={cx(styles.edge, styles.split)}>
            <span>{WRITERS.freeloader}</span>
            <span>{FRIDGE.you}</span>
          </span>
        </div>
        <p className={styles.excuse} aria-live="polite">
          {taken ? (
            <span className={styles.slip}>
              {FRIDGE.excuse}
              <span className={styles.signed}>
                <Paw className={styles.paw} />
                {WRITERS[FRIDGE.excuseBy]}
              </span>
            </span>
          ) : null}
        </p>
        <p className={styles.inGame}>{FRIDGE.inGame}</p>
      </div>
      <button
        type="button"
        className={styles.key}
        aria-expanded={open}
        data-testid="site-fridge"
        onClick={() => {
          setUsed(true);
          setOpen(!open);
        }}
      >
        <span className={cx(!open && 'site-visually-hidden')}>
          {open ? FRIDGE.close : FRIDGE.open}
        </span>
      </button>
      <div className={styles.leaf} aria-hidden="true">
        <span className={styles.handle} />
        <span className={styles.prints}>
          <Paw />
          <Paw />
          <Paw />
        </span>
        <span className={styles.magnets}>
          {[...FRIDGE.magnets].map((letter, index) => (
            <span key={index}>{letter}</span>
          ))}
        </span>
        <span className={styles.list}>
          {FRIDGE.list.map((item, index) => (
            <span key={index}>{item}</span>
          ))}
        </span>
        <span className={styles.warning}>
          {FRIDGE.warning}
          <span className={styles.signed}>
            <Paw className={styles.paw} />
            {WRITERS[FRIDGE.warningBy]}
          </span>
        </span>
      </div>
    </div>
  );
}

/** A raccoon's forearm, from the side of the fridge: cuff, wrist and five fingers closing. */
function Arm(): React.JSX.Element {
  return (
    <svg className={styles.arm} viewBox="0 0 420 150" aria-hidden="true" focusable="false">
      <path
        className={styles.fur}
        d="M430 22 330 30l-14-10-3 13-19-9 0 14-20-5 3 14c-34 3-66 6-92 8-14 1-24 8-26 20-2 14 6 28 22 33 30 7 66 10 98 12l-4 13 21-6 0 13 19-9 4 12 14-10 100 5Z"
      />
      <path
        className={styles.fingers}
        d="M186 54c-20-13-48-24-76-26-12-1-18 7-14 14 3 6 11 7 20 8 9 1 17 4 24 8-22-3-48-3-66 2-11 3-13 13-6 18 5 4 13 2 22 1 14-2 28-1 42 2-16 1-34 4-46 10-9 5-8 15 0 18 6 2 13-2 21-4 13-4 27-5 40-4-9 4-19 9-25 15-6 7-1 15 7 14 8 0 14-6 22-10 14-7 32-11 48-18Z"
      />
    </svg>
  );
}
