/**
 * "Finding people", told as beats (STORY-MODE.md §2b).
 *
 * The founder circled a chip with a dot that sat there while nothing
 * happened. This is the same wait told the way story mode tells a journey:
 * the raccoon's own search, a beat at a time, on the same beat ring. The
 * walk beats pace themselves; the last one, "Found them", is ticked only
 * when the room really answered (`findingAt` in the sim decides). If it
 * never answers, the failure and its retry live on the beat the search had
 * reached, in the raccoon's own words, rather than a toast over a frozen
 * scene; the failed chip is itself the key that looks again.
 *
 * Out of doors nobody asked to be found, so the failure says its piece and
 * goes: `PlayNet` keeps looking by itself.
 *
 * It stands in the slot the connection chip has always had, with the same
 * test id and status attribute, so nothing that waits on the connection
 * had to change.
 */

import { useEffect, useRef, useState } from 'react';
import { FINDING_BEATS, FINDING_COPY, FINDING_PACE, isPrivateFlat } from '@roomate/content';
import { findingAt, type FindingLink } from '@roomate/sim';
import { cx } from '../ui/index.ts';
import { usePlace } from '../world/place/placeStore.ts';
import { BeatRing } from './BeatRing.tsx';
import styles from './finding.module.css';

/** The connection's states, as the net store names them. */
export type FindingStatus = 'idle' | 'connecting' | 'connected' | 'reconnecting' | 'failed';

/** How often the walk beats are re-read while the search runs. */
const TICK_MS = 100;

function linkOf(status: FindingStatus, failed: boolean): FindingLink {
  if (failed) return 'failed';
  return status === 'connected' ? 'found' : 'looking';
}

/**
 * Whether the finding chip is the one to show, and for how long after the
 * room answered: the found beat stays ticked for a moment, then the head
 * count takes the slot back.
 */
export function useFindingShown(status: FindingStatus, failed: boolean): boolean {
  const [flash, setFlash] = useState(false);
  const was = useRef(status);
  useEffect(() => {
    const before = was.current;
    was.current = status;
    if (status !== 'connected' || before === 'connected') return undefined;
    setFlash(true);
    const timer = window.setTimeout(() => {
      setFlash(false);
    }, FINDING_PACE.foundSeconds * 1000);
    return () => {
      window.clearTimeout(timer);
    };
  }, [status]);
  if (failed) return true;
  if (status === 'connected') return flash;
  return true;
}

interface FindingChipProps {
  readonly status: FindingStatus;
  readonly failed: boolean;
  readonly onRetry: () => void;
}

export function FindingChip({
  status,
  failed,
  onRetry,
}: FindingChipProps): React.JSX.Element | null {
  const link = linkOf(status, failed);
  /* The search's own clock: from when it started looking, reset by a retry. */
  const [seconds, setSeconds] = useState(0);
  const started = useRef(performance.now());
  useEffect(() => {
    if (link !== 'looking') return undefined;
    started.current = performance.now();
    setSeconds(0);
    const timer = window.setInterval(() => {
      setSeconds((performance.now() - started.current) / 1000);
    }, TICK_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [link]);

  const outdoors = usePlace((s) => !isPrivateFlat(s.place));
  const [told, setTold] = useState(false);
  useEffect(() => {
    if (!outdoors || link !== 'failed') return undefined;
    const timer = window.setTimeout(() => {
      setTold(true);
    }, FINDING_PACE.failedSeconds * 1000);
    return () => {
      window.clearTimeout(timer);
      setTold(false);
    };
  }, [outdoors, link]);

  const mark = findingAt(seconds, link, FINDING_BEATS.length, FINDING_PACE.beatSeconds);
  const words =
    mark.state === 'found'
      ? FINDING_COPY.found
      : mark.state === 'failed'
        ? FINDING_COPY.failed
        : status === 'reconnecting'
          ? FINDING_COPY.rejoining
          : mark.state === 'holding'
            ? FINDING_COPY.holding
            : (FINDING_BEATS[mark.index] ?? FINDING_COPY.holding);
  const ring =
    mark.state === 'found'
      ? 'done'
      : mark.state === 'failed'
        ? 'failed'
        : mark.state === 'holding'
          ? 'holding'
          : 'running';

  const body = (
    <span key={`${mark.state}-${String(mark.index)}`} className={styles.beat}>
      <BeatRing progress={mark.progress} state={ring} />
      <span className={styles.words}>{words}</span>
    </span>
  );

  if (told) return null;

  /* Failed, the whole chip is the retry key: one target, no clipped button. */
  if (mark.state === 'failed') {
    return (
      <button
        type="button"
        className={cx(styles.chip, styles.retry)}
        onClick={onRetry}
        aria-label={FINDING_COPY.retry}
        data-testid="net-here"
        data-status="failed"
        data-finding={mark.state}
        data-beat={String(mark.index)}
      >
        {body}
      </button>
    );
  }

  return (
    <span
      className={styles.chip}
      role="status"
      data-testid="net-here"
      data-status={status}
      data-finding={mark.state}
      data-beat={String(mark.index)}
    >
      {body}
    </span>
  );
}
