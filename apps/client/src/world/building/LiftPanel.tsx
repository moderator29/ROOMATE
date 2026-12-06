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
import { ChevronUp, MoveVertical } from 'lucide-react';
import { LIFT_COPY, type PortalDef } from '@roomate/content';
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
  readonly onTake: (portal: PortalDef) => void;
}

function Row({
  row,
  onPress,
}: {
  readonly row: LiftRow;
  readonly onPress: (row: LiftRow) => void;
}): React.JSX.Element {
  const open = row.state === 'open';
  return (
    <button
      type="button"
      className={cx(styles.floor, styles[row.state])}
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
        {row.line === null ? null : <span className={styles.line}>{row.line}</span>}
      </span>
      {open ? <ChevronUp className={styles.chevron} size={18} strokeWidth={3} aria-hidden /> : null}
    </button>
  );
}

export function LiftPanel({
  place,
  portals,
  below = 0,
  busy = false,
  onTake,
}: LiftPanelProps): React.JSX.Element | null {
  const [open, setOpen] = useState(false);
  const [refused, setRefused] = useState<string | null>(null);
  const near = portals.length > 0;

  /* Walk away from the lift and the panel closes with you. */
  useEffect(() => {
    if (near) return;
    setOpen(false);
    setRefused(null);
  }, [near]);

  if (!near) return null;

  const rows = liftRows(place, portals);

  const press = (row: LiftRow): void => {
    if (row.portal !== null) {
      setOpen(false);
      setRefused(null);
      onTake(row.portal);
      return;
    }
    setRefused(row.line);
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
              {refused}
            </p>
          )}
          <div className={styles.plateGrid}>
            {rows.map((row) => (
              <Row key={row.stop.plate} row={row} onPress={press} />
            ))}
          </div>
        </div>
      </Sheet>
    </>
  );
}
