/**
 * The Freeloader's arm, reaching in from the side of the fridge: a yellow
 * sleeve, brown fur and a hand with pads and claws. It has two hands to
 * show: an open one while it makes its mind up, and one that takes hold of a
 * pot by the lid, so the label under it can still be read. The pot goes
 * between the two layers of the second.
 *
 * Measured in the pot's own pixels: the pot stands from 0,0 to 88,66.
 */

import { cx } from '../../ui/cx.ts';
import styles from './arm.module.css';

const VIEW = '-60 -70 520 210';

/** Where hair number `index` starts, 0 to 1 each way: spread evenly, with no rows in it. */
const spread = (index: number): readonly [number, number] => [
  (index * 0.754877) % 1,
  (index * 0.56984) % 1,
];

interface Hair {
  readonly d: string;
  readonly light: boolean;
}

/** Short strokes laid the way fur lies, back towards the wrist, the same every time. */
function hairs(count: number, x: number, y: number, wide: number, tall: number): readonly Hair[] {
  return Array.from({ length: count }, (_, index) => {
    const [u, v] = spread(index + 1);
    const long = 8 + (index % 5) * 1.5;
    const at = `${(x + u * wide).toFixed(1)} ${(y + v * tall).toFixed(1)}`;
    return {
      d: `M${at}q${(-long / 2).toFixed(1)} .5 ${(-long).toFixed(1)} ${String(2 + (index % 3))}`,
      light: v < 0.55 && index % 2 === 0,
    };
  });
}

const FOREARM_HAIR = hairs(110, 146, -16, 60, 58);
const HAND_HAIR = hairs(34, 104, -20, 42, 46);

function Fur({ hair }: { readonly hair: readonly Hair[] }): React.JSX.Element {
  return (
    <>
      {hair.map(({ d, light }) => (
        <path key={d} className={light ? styles.hairLight : styles.hair} d={d} />
      ))}
    </>
  );
}

/** A tufted edge from right to left, for the outline of the forearm. */
function tufts(from: number, to: number, y: number, out: 1 | -1): string {
  const steps = 7;
  const wide = (to - from) / steps;
  return Array.from({ length: steps }, (_, index) => {
    const deep = (4 + ((index * 5) % 6)) * out;
    return `l${(wide * 0.72).toFixed(1)} ${String(deep)}L${(from + wide * (index + 1)).toFixed(1)} ${(y - out * index * 0.9).toFixed(1)}`;
  }).join('');
}

const FOREARM = `M212 -26${tufts(212, 136, -24, -1)}L134 46${tufts(136, 212, 44, 1)}Z`;

function Forearm(): React.JSX.Element {
  return (
    <>
      <path className={styles.fur} d={FOREARM} />
      {/* The side turned from the lamp, and the light along the top. */}
      <path className={styles.shade} d="M136 34C170 40 210 46 250 48v12c-44 2-84-2-114-12Z" />
      <Fur hair={FOREARM_HAIR} />
      <path
        className={styles.sleeve}
        transform="translate(-40 0)"
        d="M232-46c30-8 130-16 232-18V96c-100 2-200-4-228-12-10-36-12-90-4-130Z"
      />
      <path
        className={styles.fold}
        transform="translate(-40 0)"
        d="M262-38c-8 40-6 80 2 116M306-46c-12 30-6 60-16 104M360-50c-8 44 2 90-8 136"
      />
      <path
        className={styles.hem}
        transform="translate(-40 0)"
        d="M232-46c-8 40-6 94 4 130l14 3c-10-40-12-92-4-136Z"
      />
    </>
  );
}

const CLAW = 'M-4 0Q-3 10 0 13Q4 9 4 0Z';

/** Fingers of the open hand: where each starts, bends and ends. */
const OPEN = [
  { d: 'M112-8Q92-28 74-36', at: [70, -39, 118] },
  { d: 'M104 2Q78-8 56-12', at: [51, -13, 100] },
  { d: 'M102 14Q76 12 52 15', at: [47, 16, 86] },
  { d: 'M106 26Q84 34 64 42', at: [60, 44, 68] },
  { d: 'M130-14Q126-36 114-50', at: [112, -54, 150] },
] as const;

/** Where the fingertips come down over the lid. */
const GRIP = [30, 47, 64, 81] as const;

export function ArmBehind(): React.JSX.Element {
  return (
    <svg
      className={cx(styles.arm, styles.behind)}
      viewBox={VIEW}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="raccoon-fur" x1="0" y1="0" x2="0" y2="1">
          <stop className={styles.lit} offset="0" />
          <stop className={styles.mid} offset="0.38" />
          <stop className={styles.dim} offset="1" />
        </linearGradient>
      </defs>
      <Forearm />
      <g className={styles.openHand}>
        {OPEN.map(({ d, at: [x, y, turn] }) => (
          <g key={d}>
            <path
              className={styles.claw}
              d={CLAW}
              transform={`translate(${String(x)} ${String(y)}) rotate(${String(turn)})`}
            />
            <path className={styles.finger} d={d} />
            <path className={styles.fingerLight} d={d} />
            <ellipse className={styles.pad} cx={x + 5} cy={y + 2} rx="7" ry="6" />
          </g>
        ))}
        <path
          className={styles.palm}
          d="M104-18c22-12 46-4 50 14 6 22 0 44-20 50-20 4-36-8-40-26-2-16 0-32 10-38Z"
        />
        <path
          className={styles.pad}
          d="M108 2c8-8 20-6 26 2 8 8 8 24-2 28-8 2-10-4-18-4-10 0-14-16-6-26Z"
        />
      </g>
      <g className={styles.gripHand}>
        <path
          className={styles.palm}
          d="M28-6C34-28 74-38 108-32c26 4 46 20 46 40 0 22-14 38-32 38-12 0-18-10-20-24L96 2 28 4Z"
        />
        <Fur hair={HAND_HAIR} />
        <path className={styles.knuckles} d="M42-14q6-8 12-4M60-19q7-8 13-3M78-21q8-7 14-1" />
      </g>
    </svg>
  );
}

export function ArmFront(): React.JSX.Element {
  return (
    <svg
      className={cx(styles.arm, styles.front)}
      viewBox={VIEW}
      aria-hidden="true"
      focusable="false"
    >
      <g className={styles.gripHand}>
        {GRIP.map((x, index) => (
          <g key={x}>
            <path
              className={styles.claw}
              d={CLAW}
              transform={`translate(${String(x)} ${String(12 + (index % 2) * 2)}) rotate(8)`}
            />
            <path
              className={styles.finger}
              d={`M${String(x + 8)} -13Q${String(x + 1)} -8 ${String(x)} ${String(6 + (index % 2) * 2)}`}
            />
            <path
              className={styles.fingerLight}
              d={`M${String(x + 8)} -13Q${String(x + 1)} -8 ${String(x)} ${String(6 + (index % 2) * 2)}`}
            />
          </g>
        ))}
        <path className={styles.claw} d={CLAW} transform="translate(77 42) rotate(72)" />
        <path className={styles.finger} d="M118 20Q104 38 84 40" />
        <path className={styles.fingerLight} d="M118 20Q104 38 84 40" />
      </g>
    </svg>
  );
}
