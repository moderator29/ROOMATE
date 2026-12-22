/**
 * The stairs between two landings, both ways the page draws them: a flight
 * hung across a phone with the wall behind it, and the short run that climbs
 * from one landing to the next on a desk. Each step has a lit tread.
 */

import styles from './flights.module.css';

const STEPS = 9;
const RUN = 390 / STEPS;
const DROP = 132 / STEPS;
const STAIRS = Array.from({ length: STEPS }, (_, step) => step);

/** Under the treads: a slab of concrete as thick as two of them. */
const HUNG = `M0 0${STAIRS.map((step) => `H${String(RUN * (step + 1))}V${String(DROP * (step + 1))}`).join('')}V${String(132 + DROP)}L0 ${String(DROP * 2.4)}Z`;

export function FlightDown(): React.JSX.Element {
  return (
    <svg
      className={styles.down}
      viewBox="0 0 390 132"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path className={styles.mass} d={HUNG} />
      {STAIRS.map((step) => (
        <path
          key={step}
          className={styles.tread}
          d={`M${String(RUN * step)} ${String(DROP * step + 1.5)}h${String(RUN)}`}
        />
      ))}
      <path
        className={styles.posts}
        d={STAIRS.map((step) => `M${String(RUN * (step + 0.5))} ${String(DROP * step)}v-46`).join(
          '',
        )}
      />
      <path
        className={styles.rail}
        d={`M${String(RUN * 0.2)} -48 390 ${String(132 - DROP - 44)}`}
      />
    </svg>
  );
}

const CLIMB = [0, 1, 2, 3, 4] as const;

export function FlightUp(): React.JSX.Element {
  return (
    <svg
      className={styles.up}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        className={styles.solid}
        d={`M100 100V0${CLIMB.map((step) => `H${String(80 - step * 20)}V${String(20 + step * 20)}`).join('')}Z`}
      />
      {CLIMB.map((step) => (
        <path
          key={step}
          className={styles.tread}
          d={`M${String(80 - step * 20)} ${String(step * 20 + 1)}h20`}
        />
      ))}
    </svg>
  );
}
