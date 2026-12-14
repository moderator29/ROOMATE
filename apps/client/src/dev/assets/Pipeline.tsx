/**
 * The status pipeline, drawn as the road a candidate travels.
 *
 * Used twice: across the top of the gallery as a filter with a count on each
 * stage, and inside the inspection panel to show where one candidate stands.
 * The two side statuses sit apart, because Rejected and Needs improvement
 * are exits from the road and not stops along it.
 */

import { ChevronRight } from 'lucide-react';
import { Fragment } from 'react';
import {
  PIPELINE,
  STATUS_LABELS,
  type AssetStatus,
} from '../../../../../packages/shared/src/assetRegister.ts';
import { shortStatus } from './Badges.tsx';
import { pipelineIndex } from './data.ts';
import styles from './gallery.module.css';

const SIDE: readonly AssetStatus[] = ['needs-improvement', 'rejected'];

export interface PipelineProps {
  /** Counts turn the stages into filter buttons. */
  readonly counts?: Readonly<Record<AssetStatus, number>>;
  /** The stage that is selected (as a filter) or current (for one candidate). */
  readonly current: AssetStatus | null;
  readonly onPick?: (status: AssetStatus | null) => void;
}

export function Pipeline({ counts, current, onPick }: PipelineProps): React.JSX.Element {
  const reached = current === null ? -1 : pipelineIndex(current);
  const stage = (status: AssetStatus): React.JSX.Element => {
    const state =
      status === current
        ? 'current'
        : counts === undefined && reached > pipelineIndex(status) && pipelineIndex(status) !== -1
          ? 'done'
          : 'idle';
    const body = (
      <>
        <span className={styles.stageName}>{shortStatus(status)}</span>
        {counts !== undefined && <span className={styles.stageCount}>{counts[status]}</span>}
      </>
    );
    return onPick === undefined ? (
      <span
        className={styles.stage}
        data-state={state}
        data-status={status}
        title={STATUS_LABELS[status]}
      >
        {body}
      </span>
    ) : (
      <button
        type="button"
        className={`${styles.stage ?? ''} ${styles.stageKey ?? ''}`}
        data-state={state}
        data-status={status}
        title={STATUS_LABELS[status]}
        aria-pressed={status === current}
        onClick={() => {
          onPick(status === current ? null : status);
        }}
      >
        {body}
      </button>
    );
  };

  return (
    <nav className={styles.pipeline} aria-label="Status pipeline">
      {PIPELINE.map((status, index) => (
        <Fragment key={status}>
          {index > 0 && <ChevronRight className={styles.stageArrow} size={16} aria-hidden />}
          {stage(status)}
        </Fragment>
      ))}
      <span className={styles.pipelineGap} aria-hidden />
      {SIDE.map((status) => (
        <Fragment key={status}>{stage(status)}</Fragment>
      ))}
    </nav>
  );
}
