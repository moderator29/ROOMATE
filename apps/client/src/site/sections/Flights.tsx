/**
 * A flight of stairs, from the floor above down to this one. The same drawing
 * serves a phone, where it hangs between two landings, and a desk, where it
 * is a whole storey tall; the stylesheet says how big and which way.
 */

import type { ReactNode } from 'react';
import styles from './flights.module.css';

const STEPS = 9;
const RUN = 390 / STEPS;
const DROP = 132 / STEPS;
const STAIRS = Array.from({ length: STEPS }, (_, step) => step);

/** How far over the floor the rail starts and ends, so one flight's meets the next one's. */
const HOLD = 44 + DROP / 2;

/** The treads, and the concrete under them, as thick as two and a half steps. */
const HUNG = `M0 0${STAIRS.map((step) => `H${String(RUN * (step + 1))}V${String(DROP * (step + 1))}`).join('')}L${String(390 - RUN * 1.5)} 132 0 ${String(DROP * 2.5)}Z`;

export function Flight({ children }: { readonly children?: ReactNode }): React.JSX.Element {
  return (
    <span className={styles.flight} aria-hidden="true">
      <svg
        className={styles.stairs}
        viewBox="0 0 390 132"
        preserveAspectRatio="none"
        focusable="false"
      >
        <path className={styles.mass} d={HUNG} />
        {STAIRS.map((step) => (
          <g key={step}>
            <path
              className={styles.riser}
              d={`M${String(RUN * (step + 1) - 1)} ${String(DROP * step)}v${String(DROP)}`}
            />
            <path
              className={styles.tread}
              d={`M${String(RUN * step)} ${String(DROP * step + 1)}h${String(RUN + 2)}`}
            />
          </g>
        ))}
        <path
          className={styles.posts}
          d={STAIRS.map((step) => `M${String(RUN * (step + 0.5))} ${String(DROP * step)}v-44`).join(
            '',
          )}
        />
        <path className={styles.newel} d={`M3 0V${String(-HOLD)}M387 132V${String(132 - HOLD)}`} />
        <path className={styles.rail} d={`M3 ${String(-HOLD)} 387 ${String(132 - HOLD)}`} />
        <path
          className={styles.railLit}
          d={`M3 ${String(-HOLD - 1.5)} 387 ${String(130.5 - HOLD)}`}
        />
      </svg>
      {children}
    </span>
  );
}
