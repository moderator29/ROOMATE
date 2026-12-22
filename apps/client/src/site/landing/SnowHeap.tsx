/** The drawn snow under the hero's words: page art, laid over the photograph. */

import { useId } from 'react';
import { cx } from '../../ui/cx.ts';
import { HEAP, type Heap } from './heap.ts';
import styles from './hero.module.css';

function Drawing({
  heap,
  className,
}: {
  readonly heap: Heap;
  readonly className: string | undefined;
}) {
  const id = useId();
  const [width, height] = heap.size;
  return (
    <svg
      className={cx(styles.heap, className)}
      viewBox={`0 0 ${String(width)} ${String(height)}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${id}-body`} x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0" className={styles.heapLight} />
          <stop offset="0.22" className={styles.heapMid} />
          <stop offset="0.6" className={styles.heapLight} />
        </linearGradient>
      </defs>
      <path d={heap.behind} className={styles.heapBehind} />
      <path d={heap.body} fill={`url(#${id}-body)`} data-snow="" />
      {heap.hollows.map((hollow) => (
        <path key={hollow} d={hollow} className={styles.heapHollow} />
      ))}
    </svg>
  );
}

export function SnowHeap(): React.JSX.Element {
  return (
    <>
      <Drawing heap={HEAP.wide} className={styles.heapWide} />
      <Drawing heap={HEAP.tall} className={styles.heapTall} />
    </>
  );
}
