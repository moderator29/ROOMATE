/** Available, In development or Planned: the one honest label on a place or a plan. */

import { cx } from '../../ui/cx.ts';
import { STATUS_LABEL, type Status } from '../copy/sections.ts';
import styles from './sections.module.css';

export function StatusBadge({
  status,
  className,
}: {
  readonly status: Status;
  readonly className?: string | undefined;
}): React.JSX.Element {
  return (
    <span className={cx(styles.badge, styles[status], className)}>{STATUS_LABEL[status]}</span>
  );
}
