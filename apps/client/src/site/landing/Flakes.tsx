/**
 * A few flakes shaken off the ledges, drifting through the low sun. They are
 * the page's own, over the photograph and never in it, and each falls inside
 * a strip of the picture where there is no face and no word on any screen
 * (`flakes.test.ts`). Off screen they stop, and with less motion there are none.
 */

import { useEffect, useRef, useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { vars } from '../../ui/style.ts';
import { FLAKES } from './flakes.ts';
import styles from './flakes.module.css';

export function Flakes(): React.JSX.Element {
  const air = useRef<HTMLSpanElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const node = air.current;
    if (node === null) return;
    const watch = new IntersectionObserver(([entry]) => {
      setSeen(entry?.isIntersecting ?? false);
    });
    watch.observe(node);
    return () => {
      watch.disconnect();
    };
  }, []);
  return (
    <span ref={air} className={cx(styles.air, seen && styles.falling)} aria-hidden="true">
      {(['wide', 'tall'] as const).map((shape) => (
        <span key={shape} className={styles[shape]}>
          {FLAKES[shape].map(({ x, y, fall, drift, size, seconds, late }) => (
            <span
              key={`${String(x)}-${String(y)}`}
              className={styles.path}
              style={vars({
                '--x': `${String(x)}%`,
                '--y': `${String(y)}%`,
                '--fall': String(fall / 100),
                '--drift': String(drift / 100),
                '--size': `${String(size)}px`,
                '--for': `${String(seconds)}s`,
                '--late': `${String(-late)}s`,
              })}
            >
              <i />
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}
