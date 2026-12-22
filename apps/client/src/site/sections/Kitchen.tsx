/**
 * The kitchen the fridge stands in: a dim wall behind it, what lives on top
 * of it, and the floor under it with one thing that rolled out.
 */

import { Pan, CerealBox, Plant } from './KitchenThings.tsx';
import styles from './kitchen.module.css';

/** On top, where nobody can reach and everything ends up. */
export function OnTop(): React.JSX.Element {
  return (
    <div className={styles.top} aria-hidden="true">
      <CerealBox />
      <Pan />
      <Plant />
    </div>
  );
}

export function Floor(): React.JSX.Element {
  return (
    <div className={styles.floor} aria-hidden="true">
      <span className={styles.boards} />
      <span className={styles.shadow} />
      <span className={styles.orange}>
        <i />
      </span>
    </div>
  );
}
