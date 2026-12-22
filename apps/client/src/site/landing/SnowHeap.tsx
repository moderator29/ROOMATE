/** The drawn snow under the hero's words: page art, laid over the photograph. */

import { useId } from 'react';
import { cx } from '../../ui/cx.ts';
import { HEAP, type Heap, type Patch } from './heap.ts';
import styles from './hero.module.css';

/** Patches with no edge: each is one round fade, squashed. No filter, so it costs a phone nothing. */
function Patches({ of, fill }: { readonly of: readonly Patch[]; readonly fill: string }) {
  return of.map(([x, y, rx, ry]) => (
    <ellipse key={`${String(x)}-${String(y)}`} cx={x} cy={y} rx={rx} ry={ry} fill={fill} />
  ));
}

function Drawing({
  heap,
  className,
}: {
  readonly heap: Heap;
  readonly className: string | undefined;
}) {
  const id = useId();
  const [width, height] = heap.size;
  const url = (name: string): string => `url(#${id}-${name})`;
  return (
    <svg
      className={cx(styles.heap, className)}
      viewBox={`0 0 ${String(width)} ${String(height)}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={`${id}-lit`}>
          <stop offset="0" className={styles.heapLit} />
          <stop offset="1" className={styles.heapLit} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-shade`}>
          <stop offset="0" className={styles.heapShade} stopOpacity="0.8" />
          <stop offset="0.5" className={styles.heapShade} stopOpacity="0.36" />
          <stop offset="1" className={styles.heapShade} stopOpacity="0" />
        </radialGradient>
        <clipPath id={`${id}-edge`}>
          <path d={heap.body} />
        </clipPath>
      </defs>
      <path d={heap.body} className={styles.heapBody} data-snow="" />
      <g clipPath={url('edge')}>
        {/* The rim turns away from the light: strokes that get wider and fainter. */}
        {[10, 26, 52, 90].map((line) => (
          <path key={line} d={heap.body} className={styles.heapRim} strokeWidth={line} />
        ))}
        <Patches of={heap.shade} fill={url('shade')} />
        <Patches of={heap.lit} fill={url('lit')} />
      </g>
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
