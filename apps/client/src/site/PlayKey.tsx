/**
 * The gold key: the one important action on every site page. It is a link
 * to `/play` (it works with no script, and opens in a new tab on request);
 * pressed in the page it closes the curtain from where it was pressed.
 */

import type { MouseEvent } from 'react';
import { cx } from '../ui/cx.ts';
import { ChevronRight } from '../ui/icons/site.ts';
import { useCurtain } from './curtain/curtainStore.ts';
import styles from './playKey.module.css';

export interface PlayKeyProps {
  readonly label: string;
  /** A second, smaller line under the label. */
  readonly line?: string | undefined;
  /** The game route to open on. */
  readonly route?: string | undefined;
  readonly size?: 'compact' | 'hero' | undefined;
  readonly className?: string | undefined;
  readonly testId?: string | undefined;
}

export function PlayKey({
  label,
  line,
  route = 'play',
  size = 'hero',
  className,
  testId,
}: PlayKeyProps): React.JSX.Element {
  const close = useCurtain((s) => s.close);

  const onClick = (event: MouseEvent<HTMLAnchorElement>): void => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    const box = event.currentTarget.getBoundingClientRect();
    close(route, { x: box.left + box.width / 2, y: box.top + box.height / 2 });
  };

  return (
    <a
      href={`/play#${route}`}
      className={cx(styles.key, styles[size], className)}
      onClick={onClick}
      data-testid={testId}
    >
      <span className={styles.text}>
        <span>{label}</span>
        {line === undefined ? null : <span className={styles.line}>{line}</span>}
      </span>
      <span className={styles.arrow} aria-hidden="true">
        <ChevronRight size={size === 'hero' ? 20 : 16} />
      </span>
    </a>
  );
}
