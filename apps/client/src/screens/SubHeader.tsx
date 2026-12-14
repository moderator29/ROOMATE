import { t } from '@roomate/content';
import type { ReactNode } from 'react';
import { ArrowLeft } from '../ui/icons/index.ts';
import styles from './SubHeader.module.css';

export interface SubHeaderProps {
  readonly title: string;
  readonly onBack: () => void;
  readonly right?: ReactNode;
}

/** The header every screen below Home wears: a back paddle and a title. */
export function SubHeader({ title, onBack, right }: SubHeaderProps): React.JSX.Element {
  return (
    <header className={styles.header}>
      <button type="button" className={styles.back} onClick={onBack} aria-label={t('nav.back')}>
        <ArrowLeft size={22} strokeWidth={2.6} />
      </button>
      <h1 className={styles.title}>{title}</h1>
      {right === undefined ? null : <div className={styles.right}>{right}</div>}
    </header>
  );
}
