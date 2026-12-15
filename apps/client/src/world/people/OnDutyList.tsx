/**
 * "Who's on": the people working a place this hour, and until when.
 *
 * Read from the rota (`whoIsOn` in `sim/atwork/staffing.ts`), so the line
 * on a desk, a counter or a place panel is always the same answer as the
 * people standing there. One row per post, as rows in a panel: a list is
 * read, not chosen, so nothing here is a button.
 */

import { UserRound } from '../../ui/icons/index.ts';
import { AT_WORK_COPY } from '@roomate/content';
import type { OnDuty } from '@roomate/sim';
import styles from './onDuty.module.css';

export function OnDutyList({
  lines,
  testId,
}: {
  readonly lines: readonly OnDuty[];
  readonly testId?: string;
}): React.JSX.Element | null {
  if (lines.length === 0) return null;
  return (
    <section className={styles.block} data-testid={testId} aria-label={AT_WORK_COPY.onNow}>
      <h3 className={styles.title}>{AT_WORK_COPY.onNow}</h3>
      <ul className={styles.list}>
        {lines.map((line) => (
          <li key={`${line.postId}/${line.name}`} className={styles.row}>
            <UserRound size={18} strokeWidth={2.2} aria-hidden className={styles.icon} />
            <span className={styles.name}>{line.name}</span>
            <span className={styles.post}>{line.postLabel}</span>
            <span className={styles.until}>
              {line.onBreak ? AT_WORK_COPY.onBreak : AT_WORK_COPY.until(line.untilMinute)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
