/**
 * The Freeloader's arm, reaching in from the side of the fridge, drawn after
 * his approved sheet: a loose yellow sleeve, a forearm of overlapping tufts
 * and a smooth brown hand with three fingers and a thumb. He has no claws.
 *
 * There is not a line in it. Every part is shaped by the one lamp above:
 * light on top, dark under, and a soft shadow on whatever it covers. It has
 * two hands to show, an open one while it makes its mind up and one that
 * holds a pot by the lid; the pot goes between the two layers of the second.
 *
 * Measured in the pot's own pixels: the pot stands from 0,0 to 88,66.
 */

import { cx } from '../../ui/cx.ts';
import styles from './arm.module.css';

const VIEW = '-60 -70 520 210';

type Point = readonly [x: number, y: number];

const at = (x: number, y: number): string => `${x.toFixed(1)} ${y.toFixed(1)}`;

/** A finger from its knuckle to its tip: thick, a little fuller past the middle, and blunt. */
function finger([ax, ay]: Point, [bx, by]: Point, thick: number, bend: number): string {
  const long = Math.hypot(bx - ax, by - ay);
  const [ux, uy] = [(bx - ax) / long, (by - ay) / long];
  /** A point `t` of the way along and `out` to the side, on a finger that curls by `bend`. */
  const on = (t: number, out: number): string => {
    const curl = bend * 4 * t * (1 - t);
    return at(ax + ux * long * t - uy * (out + curl), ay + uy * long * t + ux * (out + curl));
  };
  const w = thick / 2;
  return [
    `M${on(-0.1, w * 1.05)}`,
    `C${on(0.2, w * 0.98)} ${on(0.42, w * 0.9)} ${on(0.64, w * 0.98)}`,
    `C${on(0.84, w * 1.04)} ${on(1.02, w * 0.74)} ${on(1.03, 0)}`,
    `C${on(1.02, -w * 0.74)} ${on(0.84, -w * 1.04)} ${on(0.64, -w * 0.98)}`,
    `C${on(0.42, -w * 0.9)} ${on(0.2, -w * 0.98)} ${on(-0.1, -w * 1.05)}`,
    /* Round at the root too, where it goes into the hand. */
    `C${on(-0.5, -w * 0.9)} ${on(-0.5, w * 0.9)} ${on(-0.1, w * 1.05)}Z`,
  ].join('');
}

interface Tuft {
  readonly d: string;
  /** 0 along the top of the arm to 1 underneath: which light it is in. */
  readonly down: number;
}

/**
 * The forearm's fur: long tufts with their points to the hand, laid from the
 * wrist back so each covers the roots of the ones in front. No two lie quite
 * the same way, and some lie together in a clump.
 */
const TUFTS: readonly Tuft[] = Array.from({ length: 118 }, (_, index) => {
  const back = index / 118;
  const u = (index * 0.754877) % 1;
  const v = (index * 0.56984) % 1;
  const x = 138 + back * 72 + u * 8;
  const y = -23 + v * 64;
  const long = 19 + ((index * 0.3819) % 1) * 17;
  const half = 3.4 + u * 2.6;
  /* Out at the edges, and a little up or down by clumps of five. */
  const lie = (v - 0.5) * 11 + (((Math.floor(index / 5) * 0.618) % 1) - 0.5) * 9;
  const tip = at(x - long, y + lie);
  return {
    d: `M${at(x + 9, y - half)}C${at(x - long * 0.3, y - half * 1.1)} ${at(x - long * 0.7, y + lie * 0.6 - half * 0.5)} ${tip}C${at(x - long * 0.6, y + lie * 0.5 + half)} ${at(x - long * 0.2, y + half * 1.2)} ${at(x + 9, y + half)}Z`,
    down: Math.min(1, Math.max(0, v + (u - 0.5) * 0.24)),
  };
});

const LIGHTS = [styles.tuft0, styles.tuft1, styles.tuft2, styles.tuft3, styles.tuft4] as const;

function Forearm(): React.JSX.Element {
  return (
    <>
      <path className={styles.under} d="M132-22C160-30 200-32 224-30V48c-30 6-66 4-94-4Z" />
      {TUFTS.map(({ d, down }) => (
        <path key={d} className={LIGHTS[Math.min(4, Math.floor(down * 5))]} d={d} />
      ))}
      {/* It goes round: the light along its top, and its own dark side. */}
      <path className={styles.glow} d="M136-20c30-8 60-10 84-9v9c-28-2-58 2-84 8Z" />
      <path className={styles.dark} d="M130 30c30 10 62 14 92 12v14c-34 4-68 0-92-10Z" />

      <path className={styles.hole} d="M206-50c-12 34-12 82 2 118l18 4V-54Z" />
      <path
        className={styles.sleeve}
        d="M208-52c40-10 150-18 252-20V94c-90 4-190-6-246-22 8-4 6-14 2-26-8-30-10-62-8-98Z"
      />
      <path className={styles.sleeveDark} d="M214 58c60 18 160 26 246 22v16c-90 4-186-6-246-24Z" />
      <path
        className={styles.sleeveDark}
        d="M252-46c-6 30 0 66 12 104 4-34-2-74 0-106ZM304-52c-14 34-12 74-2 112 8-36 6-78 14-114Z"
      />
      <path className={styles.sleeveLit} d="M214-44c60-12 150-18 246-20v9c-90 2-186 8-246 20Z" />
      <path className={styles.stitch} d="M222-52c-8 36-6 82 6 124M227-53c-8 36-6 82 6 126" />
    </>
  );
}

const OPEN: readonly string[] = [
  finger([116, -8], [72, -40], 25, -4),
  finger([112, 8], [54, -8], 27, -3),
  finger([114, 24], [62, 32], 26, 3),
];
const OPEN_THUMB = finger([140, -10], [124, -50], 25, 4);

const HAND =
  'M98-14C106-30 134-34 152-22c12 8 16 20 14 34-2 18-14 32-32 32-20 0-34-10-38-24-3-12-3-24 2-34Z';

/** Three over the lid, side by side, and the thumb against the pot's side. */
const GRIP: readonly string[] = [
  finger([50, -24], [33, 13], 25, -5),
  finger([72, -27], [56, 15], 26, -5),
  finger([94, -23], [79, 12], 24, -5),
];
const GRIP_THUMB = finger([126, 14], [80, 40], 23, -6);

const BACK =
  'M34-8C36-32 66-44 100-42c32 2 56 14 66 24V36c-10 12-26 16-40 12-14-4-20-14-22-26L98 0 36 2Z';

function Paints(): React.JSX.Element {
  return (
    <defs>
      <linearGradient id="arm-hand" gradientUnits="userSpaceOnUse" x1="0" y1="-46" x2="0" y2="50">
        <stop className={styles.lit} offset="0" />
        <stop className={styles.mid} offset="0.42" />
        <stop className={styles.low} offset="1" />
      </linearGradient>
      <linearGradient id="arm-finger" x1="0.1" y1="0" x2="0.5" y2="1">
        <stop className={styles.lit} offset="0" />
        <stop className={styles.mid} offset="0.45" />
        <stop className={styles.low} offset="1" />
      </linearGradient>
      <linearGradient id="arm-sleeve" gradientUnits="userSpaceOnUse" x1="0" y1="-62" x2="0" y2="92">
        <stop className={styles.teeLit} offset="0" />
        <stop className={styles.tee} offset="0.4" />
        <stop className={styles.teeLow} offset="1" />
      </linearGradient>
    </defs>
  );
}

/** A finger as light sees it: what it darkens, itself, and the shine along its top. */
function Finger({ d }: { readonly d: string }): React.JSX.Element {
  return (
    <>
      <path className={styles.cast} d={d} transform="translate(3 4)" />
      <path className={styles.finger} d={d} />
      <path className={styles.sheen} d={d} transform="translate(1.500 -1)" />
    </>
  );
}

export function ArmBehind(): React.JSX.Element {
  return (
    <svg
      className={cx(styles.arm, styles.behind)}
      viewBox={VIEW}
      aria-hidden="true"
      focusable="false"
    >
      <Paints />
      <g className={styles.openHand}>
        <Finger d={OPEN_THUMB} />
        {OPEN.map((d) => (
          <Finger key={d} d={d} />
        ))}
        <path className={styles.hand} d={HAND} />
        <path className={styles.glow} d="M106-16c10-10 30-12 44-3-14-4-32-2-44 9Z" />
        <path
          className={styles.dark}
          d="M102 20c10 14 34 20 58 4-4 16-20 22-36 18-12-3-20-12-22-22Z"
        />
      </g>
      <g className={styles.gripHand}>
        <path className={styles.hand} d={BACK} />
        <path className={styles.glow} d="M50-28c24-14 70-14 100 2-34-9-70-8-100 6Z" />
        <path
          className={styles.dark}
          d="M106 18c14 18 40 20 60 6v14c-14 14-34 14-46 6-8-6-12-14-14-26Z"
        />
      </g>
      <Forearm />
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
        {/* What the hand does to the pot's own light. */}
        <path
          className={styles.onPot}
          d="M22 10C30 26 74 30 84 14l-2 34c-6 8-14 6-16-2-14-14-38-8-46-24Z"
        />
        <Finger d={GRIP_THUMB} />
        {GRIP.map((d) => (
          <Finger key={d} d={d} />
        ))}
      </g>
    </svg>
  );
}
