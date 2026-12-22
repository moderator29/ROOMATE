/**
 * What else is going on in the building, floor by floor, while the news is
 * read. A desk has the room for it; a phone keeps the hall alone.
 */

import { NEWS, type NewsItem } from '../copy/story.ts';
import { Bike, Letterboxes, Lift } from './StairThings.tsx';
import styles from './stairLife.module.css';

/** The front door of 3B. Somebody is up: there is light under it, and then there is not. */
function Door(): React.JSX.Element {
  return (
    <span className={styles.door}>
      <i className={styles.panel} />
      <i className={styles.panel} />
      <b className={styles.plate}>3B</b>
      <i className={styles.eye} />
      <i className={styles.knob} />
      <span className={styles.gap}>
        <i />
      </span>
    </span>
  );
}

/** All of it for one flat. Nobody in there has heard the bell. */
function Parcels(): React.JSX.Element {
  return (
    <span className={styles.parcels}>
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

/** It has been out in the sleet, and is telling the floor about it. */
function Umbrella(): React.JSX.Element {
  return (
    <svg className={styles.umbrella} viewBox="0 0 70 190" focusable="false">
      <ellipse className={styles.puddle} cx="34" cy="185" rx="33" ry="5" />
      <path className={styles.shaft} d="M44 20V4c0-6 14-6 14 3" />
      <path className={styles.cloth} d="M44 18c14 42 8 102-8 150-16-48-20-108-4-146Z" />
      <path className={styles.clothLit} d="M38 26c-10 36-10 88-4 134-12-44-14-96 4-134Z" />
      <path className={styles.shaft} d="M36 166v14" />
      <circle className={styles.drip} cx="36" cy="170" r="3" />
    </svg>
  );
}

/** Packed for a trip. The big one is snacks. */
function Cases(): React.JSX.Element {
  return (
    <span className={styles.cases}>
      <i className={styles.caseBig} />
      <i className={styles.caseSmall} />
    </span>
  );
}

const FOOT = 'h16v24h9c6 0 7 10 0 10H-2c-5 0-5-7-3-11Z';

/** A sofa on its way past. Whoever is under it has a tail, and has given up on the lift. */
function Sofa(): React.JSX.Element {
  return (
    <span className={styles.walk}>
      <svg className={styles.sofa} viewBox="0 0 240 150" focusable="false">
        <path
          className={styles.tail}
          d="M150 116c26-10 58-6 78 14 8 9-4 18-14 12-18-12-40-14-62-10Z"
        />
        <path className={styles.rings} d="M184 112l-4 20M203 118l-8 18M219 130l-10 12" />
        <g className={styles.footA}>
          <path d={`M92 106${FOOT.replace('H-2', 'H88')}`} />
        </g>
        <g className={styles.footB}>
          <path d={`M132 106${FOOT.replace('H-2', 'H128')}`} />
        </g>
        <path
          className={styles.sofaBack}
          d="M22 14c40-12 156-12 196 0 6 24 6 46 2 66H20c-4-20-4-42 2-66Z"
        />
        <path className={styles.sofaLit} d="M28 17c44-11 140-11 184 0-52-4-132-4-184 0Z" />
        <path className={styles.sofaFoot} d="M28 82h184v28H28Z" />
        <path className={styles.cushion} d="M34 56h84v28H34ZM122 56h84v28h-84Z" />
        <path
          className={styles.sofaArm}
          d="M4 46c0-12 30-12 30 0v64H10c-6 0-6-6-6-10ZM206 46c0-12 30-12 30 0v54c0 4 0 10-6 10h-24Z"
        />
      </svg>
    </span>
  );
}

export function Cat(): React.JSX.Element {
  return (
    <svg className={styles.cat} viewBox="0 0 110 96" focusable="false">
      <path className={styles.catTail} d="M80 86c22 6 28-8 22-24" />
      <path
        className={styles.catBody}
        d="M24 94c-6-26 0-48 18-54 22-6 44 12 46 42 0 8-2 12-6 12Z"
      />
      <path
        className={styles.catHead}
        d="M11 12l11 9c6-3 14-3 20 0l11-9c3 11 4 19 1 27-4 10-14 14-22 14S14 49 10 39c-3-8-2-16 1-27Z"
      />
      <path className={styles.catLit} d="M50 41c16 0 30 12 35 30-10-14-20-24-35-30Z" />
      <g className={styles.catEyes}>
        <ellipse cx="23" cy="35" rx="3.500" ry="4" />
        <ellipse cx="41" cy="35" rx="3.500" ry="4" />
      </g>
    </svg>
  );
}

const LIFE: Readonly<Record<NewsItem['id'], () => React.JSX.Element>> = {
  upright: () => (
    <>
      <Parcels />
      <Door />
    </>
  ),
  sleet: () => (
    <>
      <Umbrella />
      <Cases />
    </>
  ),
  travel: () => (
    <>
      <Bike />
      <span className={styles.small}>
        <Bike />
      </span>
    </>
  ),
  bosslady: () => (
    <>
      <Lift label={NEWS.lift} />
      <span className={styles.hall}>
        <Letterboxes label={NEWS.post} />
      </span>
      <Sofa />
    </>
  ),
};

export function StairLife({ id }: { readonly id: NewsItem['id'] }): React.JSX.Element {
  const Life = LIFE[id];
  return (
    <div className={styles.life} aria-hidden="true">
      <Life />
    </div>
  );
}
