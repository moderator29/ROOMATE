/**
 * What stands on each landing of the stairwell: a phone that will not make
 * up its mind, a window with sleet in it, two chairs and a whistle on a hook.
 * And, under the stairs, the lift, the letterboxes and somebody's bicycle.
 */

import type { NewsItem } from '../copy/story.ts';
import styles from './stairThings.module.css';

/** Held upright, then sideways, then upright: both are right. */
function Phone(): React.JSX.Element {
  return (
    <span className={styles.phone}>
      <i className={styles.screen}>
        <i className={styles.sun} />
        <i className={styles.hill} />
      </i>
    </span>
  );
}

/** Where each streak starts, and how far behind the others it falls. */
const SLEET = Array.from({ length: 16 }, (_, index) => ({
  left: ((index * 0.61803) % 1) * 104 - 2,
  late: ((index * 0.38197) % 1) * -1400,
  wet: index % 3 !== 0,
}));

function Window(): React.JSX.Element {
  return (
    <span className={styles.window}>
      <span className={styles.panes}>
        {SLEET.map(({ left, late, wet }) => (
          <i
            key={left}
            className={wet ? styles.rain : styles.flake}
            style={{ left: `${left.toFixed(1)}%`, animationDelay: `${late.toFixed(0)}ms` }}
          />
        ))}
      </span>
    </span>
  );
}

/** One chair for everybody else, and one for a raccoon. */
function Chairs(): React.JSX.Element {
  return (
    <span className={styles.chairs}>
      <svg className={styles.chair} viewBox="0 0 64 112" focusable="false">
        <ChairShape />
      </svg>
      <svg className={styles.chairLow} viewBox="0 0 64 112" focusable="false">
        <ChairShape />
      </svg>
    </span>
  );
}

function ChairShape(): React.JSX.Element {
  return (
    <>
      <path className={styles.woodDark} d="M44 62h7l3 50h-6ZM14 62h6l-2 50h-6Z" />
      <path className={styles.wood} d="M4 2h8l3 60-3 50H5L7 62Z" />
      <path className={styles.woodLit} d="M9 10h32c5 0 7 4 6 9l-4 26H12Z" />
      <path className={styles.woodLit} d="M5 56h50c4 0 5 3 4 6l-1 5H6Z" />
      <path className={styles.woodDark} d="M6 67h52l-1 6H7Z" />
    </>
  );
}

function Whistle(): React.JSX.Element {
  return (
    <span className={styles.hook}>
      <svg className={styles.whistle} viewBox="0 0 90 130" focusable="false">
        <path className={styles.cord} d="M45 4C20 30 22 56 40 76M45 4c26 26 24 50 8 72" />
        <path
          className={styles.metal}
          d="M14 78h60c4 0 5 3 5 6v8H48c2 14-6 26-19 26-13 0-21-9-21-20 0-9 2-16 6-20Z"
        />
        <circle className={styles.hole} cx="29" cy="98" r="10" />
        <path className={styles.metalLit} d="M16 82h56" />
        <circle className={styles.ring} cx="46" cy="76" r="6" />
      </svg>
      <span className={styles.board}>
        <i />
        <i />
        <i />
      </span>
    </span>
  );
}

const THINGS = { upright: Phone, sleet: Window, travel: Chairs, bosslady: Whistle } as const;

export function StairThing({ id }: { readonly id: NewsItem['id'] }): React.JSX.Element {
  const Thing = THINGS[id];
  return <Thing />;
}

const BOXES = ['1A', '1B', '2A', '2B', '3A', '3B'] as const;

/** Six letterboxes. All the post in the building is in one of them. */
export function Letterboxes({ label }: { readonly label: string }): React.JSX.Element {
  return (
    <span className={styles.boxes}>
      {BOXES.map((flat) => (
        <span key={flat} className={flat === '3B' ? styles.full : styles.box}>
          <b>{flat}</b>
          {flat === '3B' ? <i className={styles.post}>{label}</i> : null}
        </span>
      ))}
    </span>
  );
}

/** The lift. It has been about to arrive since the building was finished. */
export function Lift({ label }: { readonly label: string }): React.JSX.Element {
  return (
    <span className={styles.lift}>
      <b className={styles.display}>
        <i />
        {label}
      </b>
      <span className={styles.doors}>
        <i />
        <i />
      </span>
      <span className={styles.call} />
    </span>
  );
}

export function Bike(): React.JSX.Element {
  return (
    <svg className={styles.bike} viewBox="0 0 220 140" focusable="false">
      <g className={styles.wheel}>
        <circle cx="48" cy="92" r="40" />
        <circle cx="172" cy="92" r="40" />
      </g>
      <path
        className={styles.spokes}
        d="M48 52v80M8 92h80M20 64l56 56M76 64l-56 56M172 52v80M132 92h80M144 64l56 56M200 64l-56 56"
      />
      <path className={styles.frame} d="M48 92 82 40h66l24 52M82 40l26 52h-60M108 92l40-52" />
      <path className={styles.frameLit} d="M84 38h62" />
      <path className={styles.bars} d="M148 40l-6-22h22M76 40l-6-14M58 24h26" />
      <circle className={styles.hub} cx="108" cy="92" r="9" />
    </svg>
  );
}
