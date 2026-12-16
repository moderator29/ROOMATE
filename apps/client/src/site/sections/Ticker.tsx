/**
 * A band of lines the raccoons really say in the game, drifting past like a
 * sign over a shop. The second copy only closes the loop and is hidden from
 * readers; under reduced motion the band stands still and wraps.
 */

import { TICKER } from '../copy/sections.ts';
import { Crown } from '../brand/Crown.tsx';
import styles from './ticker.module.css';

function Lines({ hidden }: { readonly hidden: boolean }): React.JSX.Element {
  return (
    <ul className={styles.lines} aria-hidden={hidden ? true : undefined}>
      {TICKER.lines.map((line) => (
        <li key={line} className={styles.item}>
          <Crown size={14} tone="gold" />
          {line}
        </li>
      ))}
    </ul>
  );
}

export function Ticker(): React.JSX.Element {
  return (
    <section className={styles.ticker} aria-label={TICKER.label}>
      <div className={styles.track}>
        <Lines hidden={false} />
        <Lines hidden />
      </div>
    </section>
  );
}
