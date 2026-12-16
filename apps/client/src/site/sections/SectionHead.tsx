/**
 * The head every landing section opens with: its number and kicker on a
 * gold hairline, the title rising out of a mask, the lede after it. It
 * plays once, the first time the section comes into view.
 */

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
        <span className={styles.number}>{number}</span>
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
