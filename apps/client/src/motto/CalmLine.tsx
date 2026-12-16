/**
 * One calm line at a time, for a loading card: the calm half of the motto
 * frames the wait, and these turn under it on the smooth curve
 * (`CALM_LINES`). It starts on a different line each visit so a slow
 * connection never shows the same one twice in a row.
 */

import { useEffect, useState } from 'react';
import { CALM_LINES, MOTTO_TIMING } from '@roomate/content';
import { cx } from '../ui/index.ts';
import styles from './motto.module.css';

export interface CalmLineProps {
  readonly className?: string | undefined;
}

export function CalmLine({ className }: CalmLineProps): React.JSX.Element {
  const [at, setAt] = useState(() => Math.floor(Math.random() * CALM_LINES.length));
  useEffect(() => {
    const timer = window.setInterval(() => {
      setAt((current) => (current + 1) % CALM_LINES.length);
    }, MOTTO_TIMING.calmLineMs);
    return () => {
      window.clearInterval(timer);
    };
  }, []);
  return (
    <span key={at} className={cx(styles.calmLine, className)} data-testid="calm-line">
      {CALM_LINES[at] ?? CALM_LINES[0]}
    </span>
  );
}
