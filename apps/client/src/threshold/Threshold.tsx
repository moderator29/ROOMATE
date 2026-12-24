/**
 * A door to wait at, that opens into the place behind it.
 *
 * One picture does it all. Shut, it is the whole picture. As it opens, the
 * doorway is cut out of it and the same picture, cropped to each leaf, swings
 * away on its hinge, so what shows through is the live world underneath. The
 * view then steps through. Everything that moves is a transform or a fade,
 * which the browser runs by itself: it keeps going while the page is busy
 * building the place.
 *
 * It is never bare. A small soft copy of the picture comes with the game's own
 * code and stands there from the first frame, and the picture fades in over it.
 */

import { useCallback, useState, type ReactNode } from 'react';
import {
  THRESHOLD_PICTURE,
  THRESHOLDS,
  t,
  thresholdCopy,
  thresholdPicture,
  type ThresholdScene,
  type ThresholdId,
} from '@roomate/content';
import { cx, vars } from '../ui/index.ts';
import styles from './threshold.module.css';

export interface ThresholdProps {
  readonly door: ThresholdId;
  /** The leaves are opening: the world behind must already be drawn. */
  readonly open?: boolean;
  /** 0 to 1 of what is really done. Left out, nothing is measured and the sill only glows. */
  readonly fraction?: number | undefined;
  /** The game's name on the wall, for the way into the game itself. */
  readonly named?: boolean;
  /** What the label at the foot says. */
  readonly children?: ReactNode;
}

const percent = (share: number): string => `${(share * 100).toFixed(3)}%`;

/** The picture over its small copy, filling whatever stands for the whole of it. */
function Picture({
  door,
  fades = false,
}: {
  readonly door: ThresholdId;
  /** It comes in softly over its copy. A leaf is cut from a picture that is already there. */
  readonly fades?: boolean;
}): React.JSX.Element {
  const [came, setCame] = useState<ThresholdId | null>(null);
  /* Fetched ahead of time it may be here already, and then nothing will say it came. */
  const look = useCallback(
    (picture: HTMLImageElement | null) => {
      if (picture !== null && picture.complete && picture.naturalWidth > 0) setCame(door);
    },
    [door],
  );
  return (
    <>
      <img
        className={styles.copy}
        src={thresholdCopy(door)}
        alt=""
        draggable={false}
        decoding="sync"
        data-copy=""
      />
      <picture key={door}>
        <source
          media={`(max-aspect-ratio: ${String(THRESHOLD_PICTURE.tallBelow * 100)}/100)`}
          srcSet={thresholdPicture(door, 'tall')}
        />
        <img
          ref={look}
          className={cx(
            styles.picture,
            fades && styles.fades,
            fades && came === door && styles.came,
          )}
          src={thresholdPicture(door, 'wide')}
          alt=""
          draggable={false}
          decoding="async"
          /* Before the files of the place behind it, which fill a slow line for many seconds. */
          fetchPriority="high"
          onLoad={() => {
            setCame(door);
          }}
        />
      </picture>
    </>
  );
}

/** One leaf: the picture again, seen through the leaf's own rectangle. */
function Leaf({
  door,
  x,
  y,
  width,
  height,
  hinge,
  opens,
}: ThresholdScene['opening'] & {
  readonly door: ThresholdId;
  readonly hinge: 'left' | 'right';
  readonly opens: ThresholdScene['opens'];
}): React.JSX.Element {
  const slides = opens !== 'swing';
  const away = opens === 'up' ? [0, -height] : [hinge === 'left' ? -width : width, 0];
  return (
    <span
      className={cx(styles.leaf, slides ? styles.slides : hinge === 'right' && styles.fromRight)}
      style={{ left: percent(x), top: percent(y), width: percent(width), height: percent(height) }}
    >
      <span
        className={styles.whole}
        style={vars(
          {
            '--away': `${percent(away[0] ?? 0)}, ${percent(away[1] ?? 0)}`,
            '--give': `${percent((away[0] ?? 0) * 0.02)}, ${percent((away[1] ?? 0) * 0.02)}`,
          },
          {
            left: percent(-x / width),
            top: percent(-y / height),
            width: percent(1 / width),
            height: percent(1 / height),
            /* A sliding picture takes only its own leaf along, not the one beside it. */
            clipPath: slides
              ? `inset(${percent(y)} ${percent(1 - x - width)} ${percent(1 - y - height)} ${percent(x)})`
              : undefined,
          },
        )}
      >
        <Picture door={door} />
      </span>
    </span>
  );
}

export function Threshold({
  door,
  open = false,
  fraction,
  named = false,
  children,
}: ThresholdProps): React.JSX.Element {
  const { opening, leaves, opens, ground, someoneIn } = THRESHOLDS[door];
  const { x, y, width, height } = opening;
  const right = x + width;
  const foot = y + height;
  const half = width / 2;
  /* All of the picture but the doorway: round the outside, then round the hole. */
  const hole = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${[
    [x, y],
    [x, foot],
    [right, foot],
    [right, y],
    [x, y],
  ]
    .map(([a = 0, b = 0]) => `${percent(a)} ${percent(b)}`)
    .join(', ')})`;
  return (
    <div
      className={cx(styles.stage, open && styles.open)}
      style={open ? undefined : { background: ground }}
      data-door={door}
    >
      <div
        className={styles.plane}
        style={vars({
          '--ratio': String(THRESHOLD_PICTURE.ratio),
          '--tall': percent(THRESHOLD_PICTURE.tallShare),
          '--through': `${percent(x + half)} ${percent(y + height * 0.55)}`,
        })}
      >
        <span className={styles.wall} style={open ? { clipPath: hole } : undefined}>
          <Picture door={door} fades />
        </span>
        {!open ? null : leaves === 1 || opens === 'up' ? (
          <Leaf door={door} {...opening} hinge="left" opens={opens} />
        ) : (
          <>
            <Leaf door={door} x={x} y={y} width={half} height={height} hinge="left" opens={opens} />
            <Leaf
              door={door}
              x={x + half}
              y={y}
              width={half}
              height={height}
              hinge="right"
              opens={opens}
            />
          </>
        )}
        <span
          className={styles.sill}
          style={{ left: percent(x), top: percent(foot), width: percent(width) }}
          aria-hidden="true"
        >
          {someoneIn ? <span className={styles.feet} /> : null}
          <span
            className={cx(styles.fill, fraction === undefined && styles.unmeasured)}
            data-working={fraction === undefined ? '' : undefined}
            style={
              fraction === undefined
                ? undefined
                : { transform: `scaleX(${Math.min(1, fraction).toFixed(3)})` }
            }
          />
        </span>
      </div>
      {named ? (
        <span className={styles.name} aria-hidden="true">
          {t('brand.name')}
        </span>
      ) : null}
      {children === undefined ? null : <div className={styles.label}>{children}</div>}
    </div>
  );
}
