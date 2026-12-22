/**
 * The money chip, top right: the player's own purse, the coin and the figure.
 *
 * It shows what the player can spend, the same figure the Jar calls theirs
 * and the desks charge (DECISIONS, 14 December late night: which purse the
 * top bar shows). The house purse is the Jar's and the rent screens', where
 * it is labelled "house". The mark is the one coin, the crown coin in the
 * gold disc (`/brand/coin.svg`).
 *
 * A balance that swaps one number for another is a label. Coins arriving
 * should feel like coins arriving: three fly up from the job that paid them,
 * and as the first lands the figure climbs, the chip takes a small bump and
 * the signed amount hangs under it. Spending reads the same way
 * in reverse, in coral, with no chime: paying rent is not a reward.
 *
 * A tap opens the Wallet.
 */

import { formatCoins, formatCoinsFull, t } from '@roomate/content';
import { useEffect, useRef, useState } from 'react';
import { cx } from '../ui/cx.ts';
import { feedback, prefersReducedMotion, useCountUp, vars } from '../ui/index.ts';
import { yoursMinor } from '../state/jar.ts';
import { useProfile } from '../state/profile.ts';
import { openPlaces } from './phone/placesHome.ts';
import styles from './hud.module.css';

/** How long the bump and the figure beside it stay up. */
const FLASH_MS = 1100;

/** The coins that fly in on a gain, and when the first of them lands. */
const FLIGHT = [0, 1, 2] as const;
const LANDS_MS = 420;

/** From here on there is no room for every digit, in minor units. */
const TOO_LONG_MINOR = 10_000_000;

/** Every coin of it while it fits: 80 paid into "4K" would change nothing. */
function purse(amountMinor: number): string {
  return amountMinor < TOO_LONG_MINOR ? formatCoinsFull(amountMinor) : formatCoins(amountMinor);
}

export function CoinPill(): React.JSX.Element {
  const balance = useProfile(yoursMinor);
  /* The figure waits for the coins: it starts to climb as the first lands. */
  const [banked, setBanked] = useState(balance);
  const shown = useCountUp(banked, 520);
  const [flying, setFlying] = useState(false);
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
    const gained = balance > before;
    const land = (): void => {
      if (gained) feedback('coin');
      setBanked(balance);
    };
    if (prefersReducedMotion()) {
      land();
      return;
    }

    const wait = gained ? LANDS_MS : 0;
    setFlying(gained);
    const landing = window.setTimeout(() => {
      land();
      setChange(balance - before);
    }, wait);
    const over = window.setTimeout(() => {
      setFlying(false);
      setChange(0);
    }, wait + FLASH_MS);
    return () => {
      window.clearTimeout(landing);
      window.clearTimeout(over);
    };
  }, [balance]);

  const direction = change === 0 ? null : change > 0 ? 'up' : 'down';

  return (
    <button
      type="button"
      aria-label={t('hud.coins.open', { coins: purse(balance) })}
      className={cx(
        styles.coinKey,
        styles.pill,
        styles.coinChip,
        direction === 'up' && styles.coinUp,
        direction === 'down' && styles.coinDown,
      )}
      onClick={() => {
        openPlaces('wallet');
      }}
      /*
       * Not `coin-chip`: the kit's own CoinChip inside TopBar already owns
       * that id, and with both on screen a strict locator matched two
       * elements. The in-flat chip is a different thing in a different
       * place, so it gets its own name.
       */
      data-testid="flat-coins"
    >
      <img className={styles.coinMark} src="/brand/coin.svg" alt="" width={18} height={18} />
      {flying
        ? FLIGHT.map((coin) => (
            <img
              key={coin}
              className={styles.coinFlight}
              style={vars({ '--i': String(coin) })}
              src="/brand/coin.svg"
              alt=""
              width={18}
              height={18}
            />
          ))
        : null}
      <span className={styles.figure}>{purse(shown)}</span>
      {direction === null ? null : (
        <span
          className={cx(styles.coinDelta, direction === 'down' && styles.coinDeltaDown)}
          aria-hidden="true"
        >
          {change > 0 ? '+' : '-'}
          {formatCoins(Math.abs(change))}
        </span>
      )}
    </button>
  );
}
