/**
 * The head every landing section opens with: its number and kicker on a
 * gold hairline, the title rising out of a mask, the lede after it. It
 * plays once, the first time the section comes into view.
 */

import { useEffect, useState } from 'react';
import { cx } from '../../ui/cx.ts';
import { useInView } from '../useInView.ts';
import styles from './sections.module.css';

export interface SectionHeadProps {
  readonly id: string;
  readonly number: string;
  readonly kicker: string;
  readonly title: string;
  readonly lede?: string | undefined;
  /** Centred over a full-width block, or set left beside one. */
  readonly align?: 'left' | 'centre' | undefined;
}

/** The chapter number ticks up from 00 the first time it is seen. */
function Count({ to, run }: { readonly to: string; readonly run: boolean }): React.JSX.Element {
  const target = Number.parseInt(to, 10);
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!run || Number.isNaN(target)) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setNow(target);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const step = (at: number): void => {
      const t = Math.min(1, (at - start) / 700);
      setNow(Math.round(target * (1 - (1 - t) ** 3)));
      if (t < 1) frame = window.requestAnimationFrame(step);
    };
    frame = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(frame);
    };
  }, [run, target]);
  if (Number.isNaN(target)) return <>{to}</>;
  return <>{String(now).padStart(to.length, '0')}</>;
}

export function SectionHead({
  id,
  number,
  kicker,
  title,
  lede,
  align = 'left',
}: SectionHeadProps): React.JSX.Element {
  const [ref, seen] = useInView<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={cx(styles.head, align === 'centre' && styles.headCentre, seen && styles.shown)}
    >
      <p className={styles.kicker}>
        <span className={styles.number} aria-label={number}>
          <Count to={number} run={seen} />
        </span>
        <span className={styles.kickerLine} aria-hidden="true" />
        {kicker}
      </p>
      <h2 id={id} className={styles.title}>
        <span className={styles.titleInner}>{title}</span>
      </h2>
      {lede === undefined ? null : <p className={styles.lede}>{lede}</p>}
    </div>
  );
}
