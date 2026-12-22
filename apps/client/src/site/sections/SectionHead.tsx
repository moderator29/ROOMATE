/**
 * The head a landing section opens with: one large title whose words rise
 * into place, and a line under it. It plays once, the first time the
 * section comes into view. There is no kicker and no number: the title
 * says what the section is.
 */

import { cx } from '../../ui/cx.ts';
import { vars } from '../../ui/style.ts';
import { useInView } from '../useInView.ts';
import styles from './sections.module.css';

export interface SectionHeadProps {
  readonly id: string;
  readonly title: string;
  readonly lede?: string | undefined;
  /** Centred over a full-width block, or set left beside one. */
  readonly align?: 'left' | 'centre' | undefined;
  readonly className?: string | undefined;
}

export function SectionHead({
  id,
  title,
  lede,
  align = 'left',
  className,
}: SectionHeadProps): React.JSX.Element {
  const [ref, seen] = useInView<HTMLDivElement>();
  return (
    <div
      ref={ref}
      className={cx(
        styles.head,
        align === 'centre' && styles.headCentre,
        seen && styles.shown,
        className,
      )}
    >
      <h2 id={id} className={styles.title}>
        {title.split(' ').map((word, index) => (
          <span key={`${word}-${String(index)}`}>
            <span className={styles.word}>
              <span className={styles.wordInner} style={vars({ '--i': String(index) })}>
                {word}
              </span>
            </span>{' '}
          </span>
        ))}
      </h2>
      {lede === undefined ? null : <p className={styles.lede}>{lede}</p>}
    </div>
  );
}
