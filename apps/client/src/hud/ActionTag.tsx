/**
 * A floating action tag: the dark rounded pill with a tail that hangs over an
 * interactable — `Take Food`, `Watch TV`, `Wash Dishes`.
 *
 * **Stand-in.** Agent A1 owns `apps/client/src/ui`; when an `ActionTag` lands
 * there with these props, delete this file and change the import.
 */

import type { ReactNode } from 'react';
import styles from './hud.module.css';

export interface ActionTagProps {
  readonly label: string;
  readonly icon?: ReactNode;
  readonly onSelect?: () => void;
  readonly testId?: string;
}

export function ActionTag({ label, icon, onSelect, testId }: ActionTagProps): React.JSX.Element {
  return (
    <span className={styles.tagWrap}>
      <button type="button" className={styles.tag} onClick={onSelect} data-testid={testId}>
        {icon}
        {label}
      </button>
      <span className={styles.tagTail} aria-hidden />
    </span>
  );
}
