/**
 * What is in the fridge in 3B, drawn: each thing is a small picture that
 * stands on the foot of its box, with its label set as real type over it.
 * They share one set of paints (`FridgePaints`), so a jar and a tub are
 * plainly the same light.
 */

import type { CSSProperties, ReactNode } from 'react';
import { cx } from '../../ui/cx.ts';
import styles from './things.module.css';

const paint = (name: string): string => `url(#fridge-${name})`;

const mix = (a: string, share: number, b: string): string =>
  `color-mix(in srgb, var(--site-${a}) ${String(share)}%, var(--site-${b}))`;

type Stop = readonly [at: number, colour: string, opacity?: number];

/**
 * One lamp, over the middle of the shelf: every paint runs down and a little
 * across. `down` runs straight down; `across` is for things with a fold in them.
 */
const PAINTS: readonly {
  readonly id: string;
  readonly down?: true;
  readonly across?: true;
  readonly stops: readonly Stop[];
}[] = [
  {
    id: 'plastic',
    stops: [
      [0, 'var(--site-snow)', 0.95],
      [0.12, 'var(--site-noon)', 0.5],
      [0.7, 'var(--site-noon-shade)', 0.42],
      [1, 'var(--site-evening)', 0.55],
    ],
  },
  {
    id: 'lid',
    down: true,
    stops: [
      [0, mix('evening-shade', 55, 'sky')],
      [0.45, 'var(--site-evening-shade)'],
      [1, mix('evening', 70, 'ink')],
    ],
  },
  {
    id: 'orange',
    stops: [
      [0, mix('dusk', 55, 'snow')],
      [0.3, 'var(--site-dusk)'],
      [1, mix('dusk-shade', 72, 'ink-warm')],
    ],
  },
  {
    id: 'cream',
    stops: [
      [0, 'var(--site-snow)'],
      [0.5, 'var(--site-pearl-light)'],
      [1, mix('sunrise-shade', 80, 'ink-warm')],
    ],
  },
  {
    id: 'carton',
    across: true,
    stops: [
      [0, 'var(--site-snow)'],
      [0.66, 'var(--site-snow-shade)'],
      [0.67, mix('noon-shade', 80, 'evening')],
      [1, mix('noon-shade', 50, 'evening')],
    ],
  },
  {
    id: 'glass',
    stops: [
      [0, 'var(--site-snow)', 0.9],
      [0.16, 'var(--site-snow)', 0.25],
      [0.8, 'var(--site-noon-shade)', 0.25],
      [1, 'var(--site-evening)', 0.5],
    ],
  },
  {
    id: 'foil',
    across: true,
    stops: [
      [0, 'var(--site-snow)'],
      [0.3, 'var(--site-text-faint)'],
      [0.5, 'var(--site-snow)'],
      [0.75, mix('text-faint', 60, 'ink')],
      [1, 'var(--site-snow-shade)'],
    ],
  },
  {
    id: 'sauce',
    stops: [
      [0, mix('dusk', 70, 'sunrise')],
      [0.4, mix('dusk-shade', 80, 'ink-warm')],
      [1, mix('dusk-shade', 40, 'ink-warm')],
    ],
  },
  {
    id: 'green',
    stops: [
      [0, 'color-mix(in oklch, var(--site-plaster) 40%, seagreen)'],
      [1, 'color-mix(in srgb, seagreen 55%, var(--site-ink))'],
    ],
  },
  {
    id: 'cake',
    down: true,
    stops: [
      [0, mix('ink-warm', 72, 'dusk')],
      [1, 'var(--site-ink-warm)'],
    ],
  },
];

const LIGHT = {
  slant: { x1: 0.3, y1: 0, x2: 0.62, y2: 1 },
  down: { x1: 0, y1: 0, x2: 0, y2: 1 },
  across: { x1: 0, y1: 0, x2: 1, y2: 0 },
} as const;

function lie(down: true | undefined, across: true | undefined): keyof typeof LIGHT {
  if (down === true) return 'down';
  return across === true ? 'across' : 'slant';
}

export function FridgePaints(): React.JSX.Element {
  return (
    <svg className={styles.paints} aria-hidden="true" focusable="false">
      <defs>
        {PAINTS.map(({ id, down, across, stops }) => (
          <linearGradient key={id} id={`fridge-${id}`} {...LIGHT[lie(down, across)]}>
            {stops.map(([at, colour, opacity = 1]) => (
              <stop key={at} offset={at} style={{ stopColor: colour, stopOpacity: opacity }} />
            ))}
          </linearGradient>
        ))}
      </defs>
    </svg>
  );
}

interface ThingProps {
  readonly label?: string | undefined;
  readonly className?: string | undefined;
}

/** A thing's box: `w` by `h` of picture, its shadow on the glass, and its label. */
function Thing({
  w,
  h,
  label,
  className,
  tag,
  children,
}: ThingProps & {
  readonly w: number;
  readonly h: number;
  readonly tag?: string | undefined;
  readonly children: ReactNode;
}): React.JSX.Element {
  const box: CSSProperties = { width: w, height: h };
  return (
    <span className={cx(styles.thing, className)} style={box}>
      <svg
        viewBox={`0 0 ${String(w)} ${String(h)}`}
        width={w}
        height={h}
        aria-hidden="true"
        focusable="false"
      >
        {children}
      </svg>
      {label === undefined ? null : <b className={cx(styles.label, tag)}>{label}</b>}
    </span>
  );
}

/** Wet, because the door is never shut: a few beads down one side. */
function Beads({ x, y }: { readonly x: number; readonly y: number }): React.JSX.Element {
  return (
    <g className={styles.beads}>
      <circle cx={x} cy={y} r="1.8" />
      <circle cx={x + 5} cy={y + 7} r="1.2" />
      <circle cx={x - 1} cy={y + 13} r="1.5" />
      <path d={`M${String(x + 9)} ${String(y - 2)}v9`} />
    </g>
  );
}

/** A clip-lid tub, with last week in it. */
export function Tub({
  stolen,
  ...rest
}: ThingProps & { readonly stolen?: boolean }): React.JSX.Element {
  return (
    <Thing w={74} h={62} tag={stolen === true ? styles.orange : undefined} {...rest}>
      <path
        fill={paint('orange')}
        opacity="0.85"
        d="M8 30q15-6 29 0t29-2l-3 26q-1 6-7 6H18q-6 0-7-6Z"
      />
      <path
        fill={paint('green')}
        opacity="0.7"
        d="M9 38q14 5 28 0t28 1l-2 15q-1 6-7 6H18q-6 0-7-6Z"
      />
      <path fill={paint('plastic')} d="M6 12h62l-4 42q-1 7-8 7H18q-7 0-8-7Z" />
      <path className={styles.rim} d="M12 17l3 36" />
      <rect fill={paint('lid')} x="1" y="2" width="72" height="13" rx="4" />
      <path className={styles.shine} d="M6 5.500h44" />
      <path className={styles.under} d="M6 16.500h62" />
      <path fill={paint('lid')} d="M31 13h12v8q0 2-2 2h-8q-2 0-2-2Z" />
      <Beads x={57} y={28} />
    </Thing>
  );
}

/** The one with your name on. */
export function Pot({ label }: ThingProps): React.JSX.Element {
  return (
    <Thing w={88} h={66} label={label} tag={styles.yours}>
      <path fill={paint('cream')} d="M7 10h74l-7 48q-1 7-9 7H23q-8 0-9-7Z" />
      <path className={styles.rim} d="M14 16l5 40" />
      <path className={styles.ribs} d="M66 16l-4 46M72 16l-5 44" />
      <rect fill={paint('orange')} x="2" y="1" width="84" height="12" rx="4" />
      <path className={styles.shine} d="M8 4.500h50" />
      <path className={styles.under} d="M8 14.500h72" />
    </Thing>
  );
}

/** Half a lemon, face out, going at the edges. */
export function Lemon(): React.JSX.Element {
  return (
    <Thing w={46} h={40}>
      <path fill={paint('orange')} d="M44 18c0 12-10 21-22 21-8 0-14-4-17-9L40 8c3 3 4 6 4 10Z" />
      <ellipse className={styles.peel} cx="21" cy="19" rx="20" ry="18" />
      <ellipse className={styles.pith} cx="21" cy="19" rx="17" ry="15" />
      {[0, 60, 120, 180, 240, 300].map((turn) => (
        <path
          key={turn}
          className={styles.flesh}
          d="M21 17l-6-10q6-3.500 12 0Z"
          transform={`rotate(${String(turn)} 21 19)`}
        />
      ))}
    </Thing>
  );
}

/** A jar, and something in it that is awake. */
export function EyesJar(props: ThingProps): React.JSX.Element {
  return (
    <Thing w={62} h={78} tag={styles.low} {...props}>
      <path
        fill={paint('green')}
        opacity="0.9"
        d="M7 34q12-6 24 0t24-1v32q0 11-10 11H17q-10 0-10-11Z"
      />
      <g className={styles.eyes}>
        <circle cx="24" cy="39" r="6.500" />
        <circle cx="39" cy="39" r="6.500" />
        <circle className={styles.pupil} cx="25" cy="40" r="2.800" />
        <circle className={styles.pupil} cx="40" cy="40" r="2.800" />
      </g>
      <path fill={paint('glass')} d="M12 16h38q7 4 7 12v38q0 11-11 11H16Q5 77 5 66V28q0-8 7-12Z" />
      <path className={styles.rim} d="M11 28v36" />
      <rect fill={paint('orange')} x="9" y="2" width="44" height="14" rx="3" />
      <path className={styles.ribs} d="M16 4v10M23 4v10M30 4v10M37 4v10M44 4v10" />
      <path className={styles.shine} d="M13 5h22" />
    </Thing>
  );
}

/** A milk carton, put back. */
export function Carton(props: ThingProps): React.JSX.Element {
  return (
    <Thing w={56} h={94} {...props}>
      <path fill={paint('carton')} d="M4 30h48v58q0 5-5 5H9q-5 0-5-5Z" />
      <path fill={paint('carton')} d="M4 30 14 12h28l10 18Z" />
      <rect fill={paint('lid')} x="12" y="2" width="32" height="12" rx="2" />
      <path className={styles.crease} d="M4 30h48M36 30v62M14 12l22 18 6-18" />
      <path fill={paint('lid')} d="M4 72q8-7 16 0t16 0v20H9q-5 0-5-5Z" />
      <path className={styles.shine} d="M8 36v32" />
      <Beads x={42} y={44} />
    </Thing>
  );
}

/** Sauce, upside down, because there is one more squeeze in it. */
export function Sauce(): React.JSX.Element {
  return (
    <Thing w={36} h={88}>
      <path
        fill={paint('sauce')}
        d="M9 6q9-6 18 0 7 10 7 30v26q0 8-7 10H9q-7-2-7-10V36Q2 16 9 6Z"
      />
      <path fill={paint('cream')} d="M4 34h28v24H4Z" />
      <path className={styles.drop} d="M18 38q7 8 0 14-7-6 0-14Z" />
      <path fill={paint('cream')} d="M8 72h20l3 15H5Z" />
      <path className={styles.shine} d="M9 14q-3 8-3 16" />
    </Thing>
  );
}

/** Somebody's drink, with the straw still in. */
export function Bottle(props: ThingProps): React.JSX.Element {
  return (
    <Thing w={40} h={92} {...props}>
      <path className={styles.straw} d="M22 46 26 6l9-3" />
      <path fill={paint('orange')} opacity="0.9" d="M5 48h30v34q0 9-8 9H13q-8 0-8-9Z" />
      <path
        fill={paint('glass')}
        d="M14 16h12v12q10 5 10 18v36q0 9-8 9H12q-8 0-8-9V46q0-13 10-18Z"
      />
      <path className={styles.rim} d="M9 46v34" />
      <Beads x={27} y={54} />
    </Thing>
  );
}

/** Cake under glass, with a bite the size of a raccoon. */
export function Cake(props: ThingProps): React.JSX.Element {
  return (
    <Thing w={118} h={82} tag={styles.low} {...props}>
      <path fill={paint('cake')} d="M22 40q36-9 74 0v30H22Z" />
      <path
        className={styles.icing}
        d="M20 42q38-14 78 0v7q-5 9-10 0-5 12-11 1-6 8-11 0-6 11-12 0-5 8-11 0-6 10-12 0-5 7-11-1Z"
      />
      <path className={styles.bite} d="M70 71c-2-8 4-10 3-16 6 2 9-3 10-9 5 3 10 0 14-5l4 30Z" />
      <path fill={paint('glass')} d="M12 72V44Q12 10 59 10t47 34v28Z" />
      <path className={styles.rim} d="M20 60V44q2-18 18-26" />
      <circle fill={paint('lid')} cx="59" cy="7" r="6" />
      <path fill={paint('carton')} d="M3 71h112l-8 10H11Z" />
    </Thing>
  );
}

/** Foil, folded into a swan by somebody who should have been washing up. */
export function Swan(props: ThingProps): React.JSX.Element {
  return (
    <Thing w={96} h={74} tag={styles.low} {...props}>
      <path fill={paint('foil')} d="M10 48q20-14 46-8 18 4 34-12-2 34-26 44H26Q8 70 10 48Z" />
      <path
        fill={paint('foil')}
        d="M24 56C8 44 4 12 22 5c10-3 17 5 15 13l-9 1c2-7-7-8-8 0-2 12 6 22 18 28Z"
      />
      <path
        className={styles.creases}
        d="M30 52 48 44l-4 20 22-22-4 22 20-26M20 60l18 6M54 70l16-12"
      />
      <circle className={styles.pupil} cx="28" cy="11" r="1.800" />
    </Thing>
  );
}

/** One pizza box. It has been there longer than you have. */
export function PizzaBox(props: ThingProps): React.JSX.Element {
  return (
    <Thing w={150} h={46} tag={styles.low} {...props}>
      <path className={styles.board} d="M4 16h142v26q0 3-3 3H7q-3 0-3-3Z" />
      <path className={styles.boardTop} d="M10 5h130l8 12H2Z" />
      <path className={styles.creases} d="M4 28h142" />
      <path className={styles.cheese} d="M96 16h34q-2 12-6 6-3 14-8 2-4 8-8 0-5 10-12-8Z" />
    </Thing>
  );
}

/** Six eggs' room, one egg. */
export function Eggs(props: ThingProps): React.JSX.Element {
  return (
    <Thing w={112} h={44} {...props}>
      <path fill={paint('cream')} d="M46 24q0-19 10-19t10 19Z" />
      <path className={styles.board} d="M3 22h106l-5 18q-1 3-4 3H12q-3 0-4-3Z" />
      <path className={styles.creases} d="M20 22v20M38 22v20M56 22v20M74 22v20M92 22v20" />
      <path className={styles.shine} d="M8 25h30" />
    </Thing>
  );
}

/** What is really in the salad drawer. */
export function Remote(): React.JSX.Element {
  return (
    <Thing w={116} h={34}>
      <rect className={styles.remote} x="2" y="6" width="112" height="24" rx="9" />
      <path className={styles.shine} d="M12 10h70" />
      {[22, 38, 54, 70].map((x) => (
        <circle key={x} className={styles.button} cx={x} cy="19" r="4" />
      ))}
      <circle className={styles.power} cx="98" cy="19" r="5" />
    </Thing>
  );
}

/** The salad it is hiding behind. */
export function Lettuce(): React.JSX.Element {
  return (
    <Thing w={86} h={50}>
      <path
        fill={paint('green')}
        d="M6 48C-2 34 6 24 14 22 14 8 30 2 40 8c12-8 28-2 30 12 12 2 16 18 8 28Z"
      />
      <path
        className={styles.veins}
        d="M42 46V18M42 34 26 22M42 38l18-16M20 46q0-12-8-16M66 46q0-12 8-16"
      />
    </Thing>
  );
}
