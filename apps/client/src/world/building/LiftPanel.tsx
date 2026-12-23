/**
 * The lift of Number 14, called and ridden.
 *
 * A stair offers two directions and fits on two pills. A lift offers a
 * building, and six pills in the thumb zone would bury the way out under a
 * list. So the lift is one pill that opens its own panel: the plate, warm
 * gold on charcoal, from brand boards 01 and 02.
 *
 * Every floor the building has is on it. The three that do not open are not
 * missing from the plate and are not silently disabled either — they are
 * pressed like any other button and answer in one line, because a door that
 * refuses a player without a reason breaks CLAUDE.md §6.
 *
 * The panel goes through `Sheet`, which portals itself to the body: a fixed
 * overlay written inside the game screen sits under the action bar on a
 * phone and cannot be pressed.
 */

import { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, MoveVertical } from '../../ui/icons/index.ts';
import { LIFT_COPY, type LiftStopDef, type PortalDef } from '@roomate/content';
import { Sheet, cx, tap } from '../../ui/index.ts';
import { liftRows, type LiftRow } from './liftCar.ts';
import styles from './lift.module.css';

export interface LiftPanelProps {
  /** The floor the raccoon is standing on. */
  readonly place: string;
  /** The lift portals within reach, or none when the lift is out of reach. */
  readonly portals: readonly PortalDef[];
  /**
   * How many other pills sit under this one in the thumb column. The lift
   * stacks on top of the doors and stairs rather than over them.
   */
  readonly below?: number;
  /** Off while a crossing runs: a raccoon in a moving car cannot call it. */
  readonly busy?: boolean;
  /** The building's plate, top floor first. Number 14's when omitted; any kit tower's via `shaftPlate`. */
  readonly stops?: readonly LiftStopDef[];
  /** False when it was refused; `WayOut` then says why. */
  readonly onTake: (portal: PortalDef) => boolean;
}

/**
 * One floor button.
 *
 * Plate and name only, on one line each. The reason a floor is shut used to
 * sit under its name, and six two-line rows pushed the ground floor off the
 * bottom of a 390x844 phone — the one button a player most wants. The reason
 * is a thing you are told when you press, which is what the banner is for,
 * so only the floor you are standing on carries a line of its own.
 */
function Row({
  row,
  here,
  refused,
  onPress,
}: {
  readonly row: LiftRow;
  /** The floor the raccoon is standing on, so an arrow points the way it goes. */
  readonly here: number;
  readonly refused: boolean;
  readonly onPress: (row: LiftRow) => void;
}): React.JSX.Element {
  const open = row.state === 'open';
  const Arrow = row.stop.level > here ? ChevronUp : ChevronDown;
  return (
    <button
      type="button"
      className={cx(styles.floor, styles[row.state], refused ? styles.refusedRow : undefined)}
      data-testid={`lift-floor-${row.stop.plate}`}
      data-state={row.state}
      aria-current={row.state === 'here' ? 'true' : undefined}
      onClick={() => {
        tap();
        onPress(row);
      }}
    >
      <span className={styles.plate} aria-hidden>
        {row.stop.plate}
      </span>
      <span className={styles.text}>
        <span className={styles.name}>{row.stop.name}</span>
        {row.state === 'here' ? <span className={styles.line}>{row.line}</span> : null}
      </span>
      {open ? <Arrow className={styles.chevron} size={18} strokeWidth={3} aria-hidden /> : null}
    </button>
  );
}

export function LiftPanel({
  place,
  portals,
  below = 0,
  busy = false,
  stops,
  onTake,
}: LiftPanelProps): React.JSX.Element | null {
  const [open, setOpen] = useState(false);
  const [refused, setRefused] = useState<{ readonly plate: string; readonly line: string } | null>(
    null,
  );
  const near = portals.length > 0;

  /* Walk away from the lift and the panel closes with you. */
  useEffect(() => {
    if (near) return;
    setOpen(false);
    setRefused(null);
  }, [near]);

  if (!near) return null;

  const rows = liftRows(place, portals, stops);
  /* The floor under the raccoon's feet; 0 if the lift does not serve it. */
  const here = rows.find((row) => row.state === 'here')?.stop.level ?? 0;

  const press = (row: LiftRow): void => {
    if (row.portal !== null) {
      setOpen(false);
      setRefused(null);
      onTake(row.portal);
      return;
    }
    setRefused({ plate: row.stop.plate, line: row.line ?? LIFT_COPY.notStopping });
  };

  return (
    <>
      <div className={styles.call} style={{ ['--below' as string]: String(below) }}>
        <button
          type="button"
          className={styles.button}
          disabled={busy}
          data-testid="lift-call"
          onClick={() => {
            tap();
            setRefused(null);
            setOpen(true);
          }}
        >
          <MoveVertical size={20} strokeWidth={2.6} aria-hidden />
          <span>{LIFT_COPY.call}</span>
        </button>
      </div>
      <Sheet
        open={open}
        title={LIFT_COPY.call}
        testId="lift-panel"
        onClose={() => {
          setOpen(false);
        }}
      >
        <div className={styles.car}>
          {refused === null ? null : (
            <p className={styles.refusal} data-testid="lift-refused" role="status">
              {refused.line}
            </p>
          )}
          <div className={styles.plateGrid}>
            {rows.map((row) => (
              <Row
                key={row.stop.plate}
                row={row}
                here={here}
                refused={refused?.plate === row.stop.plate}
                onPress={press}
              />
            ))}
          </div>
        </div>
      </Sheet>
    </>
  );
}
