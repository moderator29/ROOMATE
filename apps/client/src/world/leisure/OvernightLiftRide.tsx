/**
 * Inside a lift car while it moves (the Overnight's, and Number 14's): the floor indicator over
 * the doors counting, the arrow, and the chime as it comes level.
 *
 * The car is the shared lift machine (`liftRide.ts`, `packages/sim/src/
 * lift`), stepped once a frame. The crossing to the chosen floor is taken
 * on the step its doors open there, and not before: the founder's lift
 * steps, call, doors, ride, chime, doors, out.
 */

import { useEffect, useRef } from 'react';
import type { PortalDef } from '@roomate/content';
import { playSound } from '../../audio/bus.ts';
import { ArrowDown, ArrowUp } from '../../ui/icons/index.ts';
import { rideDirection, rideDisplay, stepRide } from './liftRide.ts';
import { useLiftRide } from './useLiftRide.ts';
import styles from './overnight.module.css';

export function OvernightLiftRide({
  onArrive,
}: {
  /** Take the crossing: the doors are open on the chosen floor. */
  readonly onArrive: (portal: PortalDef) => void;
}): React.JSX.Element | null {
  const ride = useLiftRide((s) => s.ride);
  const arrive = useRef(onArrive);
  arrive.current = onArrive;
  const riding = ride !== null;

  useEffect(() => {
    if (!riding) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number): void => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const current = useLiftRide.getState().ride;
      if (current === null) return;
      const step = stepRide(current, dt);
      for (const event of step.events) {
        if (event.kind === 'chime') playSound('liftDing', { gain: 0.6 });
        if (event.kind === 'doors-open') playSound('liftDoorOpen');
        if (event.kind === 'doors-shut') playSound('liftDoorClose');
      }
      if (step.arrived) {
        useLiftRide.getState().set(null);
        arrive.current(step.ride.portal);
        return;
      }
      useLiftRide.getState().set(step.ride);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [riding]);

  if (ride === null) return null;
  const direction = rideDirection(ride);
  return (
    <div className={styles.car} data-testid="overnight-lift-ride" role="status">
      <div className={styles.carPlate}>
        <span className={styles.carArrow} aria-hidden>
          {direction > 0 ? <ArrowUp size={18} /> : direction < 0 ? <ArrowDown size={18} /> : null}
        </span>
        <span className={styles.carFloor} data-testid="overnight-lift-floor">
          {rideDisplay(ride)}
        </span>
      </div>
      <span className={styles.carNote}>{ride.portal.note ?? ''}</span>
    </div>
  );
}
