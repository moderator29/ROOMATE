/** Available, In development or Planned: the one honest label on a place or a plan. */

import { cx } from '../../ui/cx.ts';
import { STATUS_LABEL, type Status } from '../copy/sections.ts';
import styles from './sections.module.css';

export function StatusBadge({
  status,
  label,
  className,
}: {
  readonly status: Status;
  /** Words of its own beside the same little window: a place's name on the map. */
  readonly label?: string | undefined;
  readonly className?: string | undefined;
}): React.JSX.Element {
  return (
    <span className={cx(styles.badge, styles[status], className)}>
      {label ?? STATUS_LABEL[status]}
      {label === undefined ? null : (
        <span className="site-visually-hidden">, {STATUS_LABEL[status]}</span>
      )}
    </span>
  );
}
