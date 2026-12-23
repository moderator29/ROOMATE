/**
 * The rent jar, which has a button in it. Every time somebody is asked for
 * the money it rattles and a moth gets out. A drawing until the game's own
 * jar is rendered (`docs/team/t23/landing-props.md`): it keeps the place and
 * the size.
 */

import { useId } from 'react';
import { cx } from '../../ui/cx.ts';
import styles from './rentJar.module.css';

export function RentJar({
  label,
  asked,
  className,
}: {
  readonly label: string;
  /** How many times anybody has been asked: each one lets a moth out. */
  readonly asked: number;
  readonly className?: string | undefined;
}): React.JSX.Element {
  const curve = useId();
  return (
    <span className={cx(styles.jar, className)} aria-hidden="true">
      <svg key={asked} className={cx(asked > 0 && styles.rattle)} viewBox="0 0 120 160">
        <path
          className={styles.back}
          d="M26 26c-14 8-18 18-18 32v76c0 14 8 20 22 20h60c14 0 22-6 22-20V58c0-14-4-24-18-32Z"
        />
        <ellipse className={styles.floor} cx="60" cy="142" rx="42" ry="8" />
        <g className={styles.button}>
          <ellipse cx="70" cy="140" rx="10" ry="5" />
          <circle cx="67" cy="140" r="1.300" />
          <circle cx="73" cy="140" r="1.300" />
        </g>
        <path className={styles.paper} d="M9 72c26 11 76 11 102 0v42c-26 11-76 11-102 0Z" />
        <path id={curve} className={styles.line} d="M12 101c26 10 70 10 96 0" />
        <text className={styles.word} textAnchor="middle">
          <textPath href={`#${curve}`} startOffset="50%">
            {label}
          </textPath>
        </text>
        <path
          className={styles.glass}
          d="M26 26c-14 8-18 18-18 32v76c0 14 8 20 22 20h60c14 0 22-6 22-20V58c0-14-4-24-18-32Z"
        />
        <path className={styles.shine} d="M19 60c0-10 3-17 10-23v98c-7-2-10-6-10-14Z" />
        <path className={styles.edge} d="M101 52c3 6 4 10 4 18v58c0 8-2 12-6 15Z" />
        <ellipse className={styles.rim} cx="60" cy="24" rx="38" ry="9" />
        <ellipse className={styles.mouth} cx="60" cy="23" rx="31" ry="6" />
      </svg>
      {asked > 0 ? (
        <svg key={`moth-${String(asked)}`} className={styles.moth} viewBox="0 0 40 30">
          <path className={styles.wing} d="M20 15C14 2 2 2 3 10c1 7 9 10 17 7Z" />
          <path className={styles.wing} d="M20 15C26 2 38 2 37 10c-1 7-9 10-17 7Z" />
          <path className={styles.body} d="M20 9v13" />
        </svg>
      ) : null}
    </span>
  );
}
