/**
 * The bottom door of the fridge on the rota page. It says not to open it.
 *
 * Pressing it pulls the door off its seal; the lamp comes on over what the
 * four of them keep in there (`FridgeInside.tsx`), and one pot with your name
 * on. Then an arm comes in from the side and takes the pot. It happens once:
 * open it again and the shelf is as they left it. Everything here is drawn.
 */

import { useEffect, useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { FRIDGE, WRITERS } from '../copy/day.ts';
import { lessMotion } from '../day/useScene.ts';
import { FridgeInside } from './FridgeInside.tsx';
import { Paw } from './Paw.tsx';
import styles from './fridge.module.css';

/** From the press to the pot being gone: the length of `reach` in `fridgeInside.module.css`. */
const TAKEN_MS = 5200;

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
    <div
      className={cx(styles.fridge, open ? styles.open : used && styles.shut)}
      data-open={open ? '' : undefined}
    >
      <div className={styles.box}>
        <FridgeInside open={open} taken={taken} />
      </div>
      <div className={styles.plinth}>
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
        <span className={styles.back} />
        <span className={styles.side} />
        <span className={styles.face}>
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
        </span>
      </div>
    </div>
  );
}
