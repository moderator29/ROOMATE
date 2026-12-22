/**
 * The blinds: the way from the page into the game. Eight slats close over
 * the page from the top, the mark lands on them, and the game takes over on
 * the same night colour, so nothing flashes between.
 */

import { useEffect } from 'react';
import { vars } from '../../ui/style.ts';
import { RoomateMark } from '../brand/RoomateMark.tsx';
import { useCurtain } from './curtainStore.ts';
import styles from './curtain.module.css';

const CLOSE_MS = 720;
const SLATS = [0, 1, 2, 3, 4, 5, 6, 7] as const;

export interface CurtainProps {
  /** The still version for the game's first frame: already closed, no timer. */
  readonly held?: boolean | undefined;
  readonly label: string;
}

export function Curtain({ held = false, label }: CurtainProps): React.JSX.Element | null {
  const state = useCurtain((s) => s.state);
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
  return (
    <div
      className={held ? styles.held : styles.curtain}
      role="status"
      aria-label={label}
      data-testid="site-curtain"
    >
      <span className={styles.slats} aria-hidden="true">
        {SLATS.map((slat) => (
          <i key={slat} style={vars({ '--i': String(slat) })} />
        ))}
      </span>
      <RoomateMark height={104} label={label} className={styles.mark} />
    </div>
  );
}
