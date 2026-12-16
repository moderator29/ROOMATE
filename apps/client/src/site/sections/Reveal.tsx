/**
 * A block that rises into place the first time it is scrolled to. Children
 * that carry `--i` arrive one after another (sections.module.css).
 */

import type { ReactNode } from 'react';
import { cx } from '../../ui/cx.ts';
import { useInView } from '../useInView.ts';
import styles from './sections.module.css';

export interface RevealProps {
  readonly children: ReactNode;
  readonly className?: string | undefined;
  readonly as?: 'div' | 'ul' | 'ol' | undefined;
}

export function Reveal({ children, className, as = 'div' }: RevealProps): React.JSX.Element {
  const [ref, seen] = useInView<HTMLElement>();
  const Tag = as;
  return (
    <Tag
      ref={ref as React.RefObject<never>}
      className={cx(styles.reveal, seen && styles.shown, className)}
    >
      {children}
    </Tag>
  );
}
