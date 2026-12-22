/**
 * Getting in, and getting out again.
 *
 * Two controls on the same right-edge rung the counter pill uses, because
 * walking up to your own car is the same kind of thing as walking up to a
 * stall: something the thumb does without the player moving their hand.
 * Only one of them is ever on screen — you are either beside a car or in
 * one.
 *
 * Nothing here decides anything. Whether a car is in reach is the sim's
 * `canEnter`, polled by the street; whether it has stopped enough to be got
 * out of is `isParked`, and the refusal line it answers with is written in
 * `state/driving.ts` rather than here. Nor does it word anything: every line
 * on these two buttons is a `TRANSIT_COPY` id, like every other line the
 * Kerb shows.
 */

import { useEffect } from 'react';
import { CarFront, Hand, LogOut } from '../../ui/icons/index.ts';
import { tt } from '@roomate/content';
import { tap } from '../../ui/index.ts';
import { cx } from '../../ui/cx.ts';
import { useDriving } from '../../state/driving.ts';
import styles from './drive.module.css';
import { takeTheWheel } from './driverSeat.ts';
import { SpeedReadout } from './SpeedReadout.tsx';
import { isTyping } from '../../input/typing.ts';

export interface DrivePromptProps {
  /** Whether the car has stopped. The street reads the drive; this asks it. */
  readonly parked: boolean;
  /** Off while a crossing runs, so nobody climbs into a car mid-step. */
  readonly enabled: boolean;
}

/** How long a refusal stays on screen before it goes of its own accord. */
const REFUSAL_MS = 2200;

export function DrivePrompt({ parked, enabled }: DrivePromptProps): React.JSX.Element | null {
  const nearby = useDriving((s) => s.nearby);
  const riding = useDriving((s) => s.riding);
  const braking = useDriving((s) => s.braking);
  const stage = useDriving((s) => s.stage);
  const refusal = useDriving((s) => s.refusal);
  const heldBy = useDriving((s) => s.heldBy);
  const getOut = useDriving((s) => s.getOut);
  const setBraking = useDriving((s) => s.setBraking);
  const clearRefusal = useDriving((s) => s.clearRefusal);

  /* A refusal is read and then gone, like the way out's own. */
  useEffect(() => {
    if (refusal === null) return;
    const timer = window.setTimeout(clearRefusal, REFUSAL_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [refusal, clearRefusal]);

  /* Space is the brake on a desktop keyboard, held rather than toggled. */
  useEffect(() => {
    if (riding === null) return;
    const down = (e: KeyboardEvent): void => {
      if (e.code !== 'Space' || e.repeat || isTyping(e.target)) return;
      e.preventDefault();
      setBraking(true);
    };
    const up = (e: KeyboardEvent): void => {
      if (e.code !== 'Space') return;
      setBraking(false);
    };
    const clear = (): void => {
      setBraking(false);
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
      setBraking(false);
    };
  }, [riding, setBraking]);

  if (riding !== null) {
    return (
      <div className={styles.cluster} data-testid="drive-controls" data-stage={stage}>
        {refusal === null && heldBy === null ? null : (
          <p className={styles.refusal} role="status" data-testid="drive-held">
            {refusal ?? (heldBy === null ? null : tt(`drive.held.${heldBy}`))}
          </p>
        )}
        <button
          type="button"
          className={cx(styles.prompt, (!parked || stage !== 'ready') && styles.quiet)}
          data-testid="drive-get-out"
          data-parked={parked ? 'yes' : 'no'}
          disabled={stage !== 'ready'}
          onClick={() => {
            tap();
            getOut(parked);
          }}
        >
          <span className={styles.icon}>
            <LogOut size={20} strokeWidth={2.6} aria-hidden />
          </span>
          <span className={styles.text}>
            <span>{tt('drive.out')}</span>
            <span className={styles.note}>{parked ? riding.label : tt('drive.out.stop')}</span>
          </span>
        </button>
        {/* One row under Get out: the number, then the pedal at the thumb. */}
        <div className={styles.row}>
          <SpeedReadout />
          <button
            type="button"
            className={cx(styles.pedal, braking && styles.held)}
            data-testid="drive-brake"
            aria-pressed={braking}
            onPointerDown={() => {
              tap();
              setBraking(true);
            }}
            onPointerUp={() => {
              setBraking(false);
            }}
            onPointerLeave={() => {
              setBraking(false);
            }}
            onPointerCancel={() => {
              setBraking(false);
            }}
          >
            <Hand size={20} strokeWidth={2.6} aria-hidden />
            <span>{tt('drive.brake')}</span>
          </button>
        </div>
      </div>
    );
  }

  if (nearby === null || !enabled) return null;

  return (
    <div className={cx(styles.cluster, styles.onFoot)}>
      {refusal === null ? null : (
        <p className={styles.refusal} role="status">
          {refusal}
        </p>
      )}
      <button
        type="button"
        className={styles.prompt}
        data-testid="drive-get-in"
        data-vehicle={nearby.vehicleId}
        onClick={() => {
          tap();
          void takeTheWheel(nearby);
        }}
      >
        <span className={styles.icon}>
          <CarFront size={20} strokeWidth={2.6} aria-hidden />
        </span>
        <span className={styles.text}>
          <span>{tt('drive.in')}</span>
          <span className={styles.note}>{nearby.label}</span>
        </span>
      </button>
    </div>
  );
}
