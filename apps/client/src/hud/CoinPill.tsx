/**
 * The money chip, top right: the player's own purse, "Yours".
 *
 * It shows what the player can spend, the same figure the Jar calls theirs
 * and the desks charge (DECISIONS, 14 December late night: which purse the
 * top bar shows). The house purse is the Jar's and the rent screens', where
 * it is labelled "house". The mark is the one coin, the crown coin in the
 * gold disc (`/brand/coin.svg`).
 *
 * A balance that swaps one number for another is a label. Coins arriving
 * should feel like coins arriving, so the figure counts up, the chip takes a
 * small bump, and a signed delta floats off it. Spending reads the same way
 * in reverse, in coral, with no chime: paying rent is not a reward.
 */

import { formatCoins, t } from '@roomate/content';
import { useEffect, useRef, useState } from 'react';
import { cx } from '../ui/cx.ts';
import { feedback, prefersReducedMotion, useCountUp } from '../ui/index.ts';
import { yoursMinor } from '../state/jar.ts';
import { useProfile } from '../state/profile.ts';
import styles from './hud.module.css';

/** How long the bump and the floating figure stay up. */
const FLASH_MS = 700;

export function CoinPill(): React.JSX.Element {
  const balance = useProfile(yoursMinor);
  const shown = useCountUp(balance, 520);
  const previous = useRef(balance);
  // The change and its direction have to be held together in one piece of
  // state: by the time an effect has noticed the balance moved, the figure
  // it moved from is already gone.
  const [change, setChange] = useState(0);

  useEffect(() => {
    const before = previous.current;
    previous.current = balance;
    if (balance === before) return;
    // Only earning gets a sound. A deduction the player chose already had
    // its own confirmation, and rent going out is an alert, not a chime.
    if (balance > before) feedback('coin');
    if (prefersReducedMotion()) return;

    setChange(balance - before);
    const timer = window.setTimeout(() => {
      setChange(0);
    }, FLASH_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [balance]);

  const direction = change === 0 ? null : change > 0 ? 'up' : 'down';

  return (
    <span
      className={cx(
        styles.pill,
        styles.coinChip,
        direction === 'up' && styles.coinUp,
        direction === 'down' && styles.coinDown,
      )}
      /*
       * Not `coin-chip`: the kit's own CoinChip inside TopBar already owns
       * that id, and with both on screen a strict locator matched two
       * elements. The in-flat chip is a different thing in a different
       * place, so it gets its own name.
       */
      data-testid="flat-coins"
    >
      <img className={styles.coinMark} src="/brand/coin.svg" alt="" width={18} height={18} />
      {/*
        The figure is one thing to a screen reader, not a label stuck on a
        plain span: `aria-label` on a span with no role is ignored by most of
        them. `role="img"` gives it one, and the name is built from the same
        `shown` the eye reads, so the two can never disagree mid count-up.
      */}
      <span className={styles.purseName} aria-hidden="true">
        {t('money.purse.yours.label')}
      </span>
      <span role="img" aria-label={t('money.purse.yours.balance', { coins: formatCoins(shown) })}>
        {formatCoins(shown)}
      </span>
      {direction === null ? null : (
        <span
          className={cx(styles.coinDelta, direction === 'down' && styles.coinDeltaDown)}
          aria-hidden="true"
        >
          {change > 0 ? '+' : '-'}
          {formatCoins(Math.abs(change))}
        </span>
      )}
    </span>
  );
}
