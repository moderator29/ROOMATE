/**
 * The Jar, with the coins visibly leaving it.
 *
 * `docs/FEEL.md` §8: a fare is felt when the balance goes down in front of
 * you, not when a ledger is read afterwards. This watches the purse, and
 * when it falls it counts the number down and floats the amount that left
 * away above it. It decides nothing — the fare was settled by the
 * simulation long before this ever renders.
 */

import { useEffect, useRef, useState } from 'react';
import { formatCoinsFull, tt } from '@roomate/content';
import { Coins } from '../parts/Coins.tsx';
import styles from './KerbScreen.module.css';

/** How long the count-down takes, and how long the amount stays up. */
const COUNT_MS = 700;
const DROP_MS = 950;

export interface JarDropProps {
  readonly balanceMinor: number;
  readonly testId?: string;
}

/** Whole Coins, so a counting balance never shows part of one. */
function wholeCoins(minor: number): number {
  return Math.round(minor / 100) * 100;
}

export function JarDrop({ balanceMinor, testId }: JarDropProps): React.JSX.Element {
  const [shown, setShown] = useState(balanceMinor);
  const [left, setLeft] = useState<number | null>(null);
  const from = useRef(balanceMinor);

  useEffect(() => {
    const start = from.current;
    const fell = start - balanceMinor;
    if (fell <= 0) {
      from.current = balanceMinor;
      setShown(balanceMinor);
      return undefined;
    }
    setLeft(fell);
    const began = performance.now();
    let frame = 0;
    const step = (now: number): void => {
      const t = Math.min(1, (now - began) / COUNT_MS);
      const eased = 1 - (1 - t) * (1 - t);
      setShown(wholeCoins(start - fell * eased));
      if (t < 1) {
        frame = requestAnimationFrame(step);
        return;
      }
      from.current = balanceMinor;
      setShown(balanceMinor);
    };
    frame = requestAnimationFrame(step);
    const clear = window.setTimeout(() => {
      setLeft(null);
    }, DROP_MS);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(clear);
    };
  }, [balanceMinor]);

  return (
    <p className={styles.jar} data-testid={testId}>
      <span className={styles.jarLabel}>{tt('kerb.jar')}</span>
      <Coins amountMinor={shown} exact size="row" />
      {left === null ? null : (
        <span className={styles.drop} data-testid="kerb-jar-drop">
          {`-${formatCoinsFull(left)}`}
        </span>
      )}
    </p>
  );
}
