/**
 * The gold key: the one important action on every site page. It is a link
 * to `/play` (it works with no script, and opens in a new tab on request),
 * pressed in the page it closes the crown curtain from where it was
 * pressed. On a desktop pointer it leans a few pixels toward the cursor.
 */

import { useRef, type MouseEvent, type PointerEvent } from 'react';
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

const LEAN_PX = 6;

export function PlayKey({
  label,
  line,
  route = 'play',
  size = 'hero',
  className,
  testId,
}: PlayKeyProps): React.JSX.Element {
  const close = useCurtain((s) => s.close);
  const key = useRef<HTMLAnchorElement>(null);

  const onClick = (event: MouseEvent<HTMLAnchorElement>): void => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    const box = event.currentTarget.getBoundingClientRect();
    close(route, { x: box.left + box.width / 2, y: box.top + box.height / 2 });
  };

  const onMove = (event: PointerEvent<HTMLAnchorElement>): void => {
    if (event.pointerType !== 'mouse' || key.current === null) return;
    const box = key.current.getBoundingClientRect();
    const dx = (event.clientX - (box.left + box.width / 2)) / (box.width / 2);
    const dy = (event.clientY - (box.top + box.height / 2)) / (box.height / 2);
    key.current.style.setProperty('--lean-x', `${(dx * LEAN_PX).toFixed(1)}px`);
    key.current.style.setProperty('--lean-y', `${(dy * LEAN_PX * 0.6).toFixed(1)}px`);
  };

  const onLeave = (): void => {
    key.current?.style.setProperty('--lean-x', '0px');
    key.current?.style.setProperty('--lean-y', '0px');
  };

  return (
    <a
      ref={key}
      href={`/play#${route}`}
      className={cx(styles.key, styles[size], className)}
      onClick={onClick}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      data-testid={testId}
    >
      <span className={styles.text}>
        <span className={styles.label}>{label}</span>
        {line === undefined ? null : <span className={styles.line}>{line}</span>}
      </span>
      <span className={styles.arrow} aria-hidden="true">
        <ChevronRight size={size === 'hero' ? 20 : 16} />
      </span>
    </a>
  );
}
