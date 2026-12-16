/**
 * The crown curtain (docs/LANDING-BRIEF.md §6). The night grows out of the
 * key that was pressed until it fills the screen, the crown draws itself in
 * the middle and a gold hairline runs under it while the game arrives. The
 * game's own loading card is the same night, so nothing flashes between.
 */

import { useEffect } from 'react';
import { vars } from '../../ui/style.ts';
import { Crown } from '../brand/Crown.tsx';
import { useCurtain } from './curtainStore.ts';
import styles from './curtain.module.css';

const CLOSE_MS = 720;

export interface CurtainProps {
  /** The still version for the game's first frame: no growing, no timer. */
  readonly held?: boolean | undefined;
  readonly label: string;
}

export function Curtain({ held = false, label }: CurtainProps): React.JSX.Element | null {
  const state = useCurtain((s) => s.state);
  const origin = useCurtain((s) => s.origin);
  const closed = useCurtain((s) => s.closed);

  useEffect(() => {
    if (held || state !== 'closing') return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = window.setTimeout(closed, still ? 0 : CLOSE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [held, state, closed]);

  if (!held && state !== 'closing') return null;
  const x = origin === null ? '50%' : `${String(Math.round(origin.x))}px`;
  const y = origin === null ? '50%' : `${String(Math.round(origin.y))}px`;
  return (
    <div
      className={held ? styles.held : styles.curtain}
      style={vars({ '--from-x': x, '--from-y': y })}
      role="status"
      aria-label={label}
      data-testid="site-curtain"
    >
      <div className={styles.stack}>
        <Crown size={72} reveal={!held} />
        <span className={styles.track} aria-hidden="true">
          <span className={styles.run} />
        </span>
      </div>
    </div>
  );
}
