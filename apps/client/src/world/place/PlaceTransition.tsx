/**
 * The crossing, on screen.
 *
 * The new place is already mounted behind this: the store swaps `place` the
 * moment a portal is taken, so what the panel is covering is the destination
 * building itself rather than nothing. It holds for the portal's own honest
 * time — a door is half a second, three flights of stairs longer, the lift
 * longest of all — and then gets out of the way.
 *
 * Nothing here says "loading". A door shows a wipe and no words at all; a
 * stair and a lift say where they are taking you, and the lift says which
 * floor, which is the only number in the game worth reading on a wait.
 */

import { useEffect } from 'react';
import { ArrowDown, ArrowUp, Footprints } from '../../ui/icons/index.ts';
import { planCrossing, playCrossing } from '../../audio/crossingCues.ts';
import { motionMs } from '../../ui/motion.ts';
import { usePlace } from './placeStore.ts';
import styles from './transition.module.css';

/** Below this, a crossing is a wipe with nothing written on it. */
const WORDS_ABOVE_SECONDS = 0.8;


export function PlaceTransition(): React.JSX.Element | null {
  const crossing = usePlace((s) => s.crossing);
  const settle = usePlace((s) => s.settle);

  useEffect(() => {
    if (crossing === null) return;
    /*
     * The world's own sounds for the crossing: a door, the stairs, the lift.
     * Not cancelled when the crossing settles: the last cue (the lift doors
     * opening) lands just after the reveal, and is short.
     */
    playCrossing(planCrossing(crossing.portalId, crossing.kind, crossing.seconds + motionMs('--motion-enter') / 1000));

    const timer = window.setTimeout(
      () => {
        settle();
      },
      crossing.seconds * 1000 + motionMs('--motion-enter') + motionMs('--motion-exit'),
    );
    return () => {
      window.clearTimeout(timer);
    };
  }, [crossing, settle]);

  if (crossing === null) return null;

  const words = crossing.seconds >= WORDS_ABOVE_SECONDS;
  const down = (crossing.note ?? '').toLowerCase().includes('down');

  return (
    <div
      className={styles.scrim}
      style={{ ['--hold' as string]: `${String(crossing.seconds * 1000)}ms` }}
      data-testid="place-transition"
      data-portal={crossing.portalId}
      role="status"
      aria-live="polite"
    >
      {words ? (
        <div className={styles.card}>
          <span className={styles.where}>{crossing.toName}</span>
          {crossing.note === null ? null : crossing.kind === 'lift' ? (
            <span className={styles.plate}>
              <span className={styles.arrow}>
                {down ? (
                  <ArrowDown size={18} strokeWidth={3} aria-hidden />
                ) : (
                  <ArrowUp size={18} strokeWidth={3} aria-hidden />
                )}
              </span>
              {crossing.note}
            </span>
          ) : (
            <span className={styles.plate}>
              <Footprints size={18} strokeWidth={3} aria-hidden />
              {crossing.note}
            </span>
          )}
          <span className={styles.bar}>
            <span className={styles.fill} />
          </span>
        </div>
      ) : null}
    </div>
  );
}
