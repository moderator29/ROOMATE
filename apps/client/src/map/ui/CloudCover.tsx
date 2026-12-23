/**
 * The cloud the map opens through.
 *
 * It is on the screen from the first frame, while the city is still being
 * drawn behind it, and parts the moment there is a city to see. Only page
 * elements sliding: it moves smoothly even while the drawing keeps the phone
 * busy. Which moment that is, the style sheet reads off the canvas.
 */

import type { MapPalette } from '../draw/colours.ts';
import { cx } from '../../ui/index.ts';
import styles from './CityMap.module.css';

type Spot = readonly [x: number, y: number, size: number];

/** One cloud: round on top, flat underneath, in its own units. */
const PUFFS: readonly Spot[] = [
  [-22, 0, 9],
  [-12, -5, 12],
  [1, -9, 15],
  [15, -4, 12],
  [25, 1, 8],
  [2, 3, 17],
];

/** Where they float on one bank, back to front, down a 100 by 200 box. */
const CLOUDS: readonly Spot[] = [
  [58, 12, 1],
  [16, 30, 1.25],
  [60, 56, 1.15],
  [8, 82, 1.1],
  [56, 104, 1.3],
  [14, 134, 1.3],
  [60, 156, 1.05],
  [22, 184, 1.2],
];

export function CloudCover({ palette }: { readonly palette: MapPalette }): React.JSX.Element {
  const dark = palette.light.night > 0.5;
  const sky = dark ? '#4e63a2' : '#d8e2f2';
  const under = dark ? '#43568f' : '#b9c8e2';
  const over = dark ? '#6076b8' : '#f6f9fe';
  return (
    <div className={styles.cover} aria-hidden="true">
      {[styles.coverLeft, styles.coverRight].map((side) => (
        <svg
          key={side}
          className={cx(styles.coverBank, side)}
          viewBox="0 0 100 200"
          preserveAspectRatio="none"
        >
          <rect x={-10} width={68} height={200} fill={sky} />
          {CLOUDS.map(([x, y, size]) => (
            <g key={y} transform={`translate(${String(x)} ${String(y)}) scale(${String(size)})`}>
              {PUFFS.map(([px, py, r]) => (
                <ellipse key={px} cx={px} cy={py + 3} rx={r} ry={r * 0.72} fill={under} />
              ))}
              {PUFFS.map(([px, py, r]) => (
                <ellipse key={px} cx={px} cy={py} rx={r} ry={r * 0.72} fill={over} />
              ))}
            </g>
          ))}
        </svg>
      ))}
    </div>
  );
}
