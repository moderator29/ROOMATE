/**
 * The cabin from above, one row per line, A to C, the aisle, D to F. Free
 * seats can be tapped; taken ones are drawn and refused; yours is lit.
 *
 * Which seats are taken is `takenSeats` in the simulation, seeded by the
 * flight, so the desk's own check on purchase agrees with this drawing.
 */

import { useMemo } from 'react';
import { AIRPORT_FLIGHT_COPY, FLIGHTS, type CabinId } from '@roomate/content';
import { SEAT_LETTERS, cabinRows, takenSeats } from '@roomate/sim';
import { cx, tap } from '../../../ui/index.ts';
import styles from './seatMap.module.css';

const COPY = AIRPORT_FLIGHT_COPY.booking;

export interface SeatMapProps {
  readonly flightId: string;
  readonly cabin: CabinId;
  readonly chosen: string | null;
  readonly onChoose: (seat: string) => void;
}

export function SeatMap({ flightId, cabin, chosen, onChoose }: SeatMapProps): React.JSX.Element {
  const taken = useMemo(() => takenSeats(flightId, FLIGHTS.scheduleSeed), [flightId]);
  const { first, last } = cabinRows(cabin);
  const rows = Array.from({ length: last - first + 1 }, (_, i) => first + i);

  return (
    <div className={styles.map} data-testid="air-seat-map">
      <ul className={styles.legend} aria-hidden="true">
        <li>
          <span className={cx(styles.swatch, styles.free)} />
          {COPY.legend.free}
        </li>
        <li>
          <span className={cx(styles.swatch, styles.taken)} />
          {COPY.legend.taken}
        </li>
        <li>
          <span className={cx(styles.swatch, styles.yours)} />
          {COPY.legend.yours}
        </li>
      </ul>
      <div className={styles.cabin} role="group" aria-label={COPY.seatTitle}>
        {rows.map((row) => (
          <div key={row} className={styles.row}>
            {SEAT_LETTERS.map((letter, i) => {
              const seat = `${row}${letter}`;
              const isTaken = taken.has(seat);
              const isYours = seat === chosen;
              return (
                <span key={letter} className={styles.cell}>
                  {i === 3 ? (
                    <span className={styles.aisle} aria-hidden="true">
                      {row}
                    </span>
                  ) : null}
                  <button
                    type="button"
                    className={cx(styles.seat, isTaken && styles.taken, isYours && styles.yours)}
                    disabled={isTaken}
                    aria-pressed={isYours}
                    aria-label={isTaken ? `${seat}, ${COPY.legend.taken}` : seat}
                    data-testid={`air-seat-${seat}`}
                    onClick={() => {
                      tap();
                      onChoose(seat);
                    }}
                  >
                    {letter}
                  </button>
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
