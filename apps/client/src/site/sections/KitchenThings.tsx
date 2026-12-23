/** What stands on top of the fridge: an empty cereal box, a pan and a plant that is trying. */

import { DAY } from '../copy/day.ts';
import styles from './kitchen.module.css';

export function CerealBox(): React.JSX.Element {
  return (
    <span className={styles.cereal}>
      <i />
      <b>{DAY.cereal}</b>
    </span>
  );
}

export function Pan(): React.JSX.Element {
  return (
    <svg className={styles.pan} viewBox="0 0 150 46" focusable="false">
      <path className={styles.iron} d="M4 12h92l-7 26q-2 7-9 7H20q-7 0-9-7Z" />
      <path className={styles.ironLight} d="M2 8h96v6H2Z" />
      <path className={styles.ironLight} d="M96 12q30-8 50-8 4 0 4 4t-4 4q-24 0-50 8Z" />
      <path className={styles.glint} d="M14 18l5 20" />
    </svg>
  );
}

export function Plant(): React.JSX.Element {
  return (
    <svg className={styles.plant} viewBox="0 0 90 92" focusable="false">
      <g className={styles.leaves}>
        <path d="M44 60C40 40 24 34 8 36c4 16 20 24 36 24Z" />
        <path d="M45 58C40 36 30 20 18 10c-4 20 8 40 27 48Z" />
        <path d="M46 58c-4-22 2-42 12-54 10 18 4 42-12 54Z" />
        <path d="M46 60c4-18 20-28 38-26-2 18-20 28-38 26Z" />
      </g>
      <path className={styles.clay} d="M26 60h40l-5 28q-1 4-5 4H36q-4 0-5-4Z" />
      <path className={styles.clayLight} d="M23 56h46v9H23Z" />
    </svg>
  );
}
