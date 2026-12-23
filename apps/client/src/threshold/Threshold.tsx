/**
 * A door to wait at, that opens into the place behind it.
 *
 * One picture does it all. Shut, it is the whole picture. As it opens, the
 * doorway is cut out of it and the same picture, cropped to each leaf, swings
 * away on its hinge, so what shows through is the live world underneath. The
 * view then steps through. Everything that moves is a transform or a fade,
 * which the browser runs by itself: it keeps going while the page is busy
 * building the place.
 */

import { useState, type ReactNode } from 'react';
import {
  THRESHOLD_PICTURE,
  THRESHOLDS,
  t,
  thresholdPicture,
  type ThresholdScene,
  THRESHOLD_VISITOR,
  type ThresholdId,
  visitorPicture,
} from '@roomate/content';
import { visitorToday } from './fetchPictures.ts';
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

/** The picture, filling whatever stands for the whole of it. */
function Picture({ door }: { readonly door: ThresholdId }): React.JSX.Element {
  return (
    <picture>
      <source
        media={`(max-aspect-ratio: ${String(THRESHOLD_PICTURE.tallBelow * 100)}/100)`}
        srcSet={thresholdPicture(door, 'tall')}
      />
      <img
        className={styles.picture}
        src={thresholdPicture(door, 'wide')}
        alt=""
        draggable={false}
        decoding="async"
      />
    </picture>
  );
}

/** Whatever has turned up on the floor today, laid over its own patch of the picture. */
function Visitor({ door }: { readonly door: ThresholdId }): React.JSX.Element | null {
  const [visitor] = useState(() => visitorToday(door));
  if (visitor === null) return null;
  const { x, y, width, height } = THRESHOLD_VISITOR;
  return (
    <img
      className={styles.visitor}
      src={visitorPicture(door, visitor)}
      style={{ left: percent(x), top: percent(y), width: percent(width), height: percent(height) }}
      alt=""
      draggable={false}
      /* The picture under it is whole without it. */
      onError={(event) => {
        event.currentTarget.hidden = true;
      }}
    />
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
  slides,
}: ThresholdScene['opening'] & {
  readonly door: ThresholdId;
  readonly hinge: 'left' | 'right';
  readonly slides: boolean;
}): React.JSX.Element {
  return (
    <span
      className={cx(styles.leaf, slides ? styles.slides : hinge === 'right' && styles.fromRight)}
      style={{ left: percent(x), top: percent(y), width: percent(width), height: percent(height) }}
    >
      <span
        className={styles.whole}
        style={vars(
          { '--away': percent(hinge === 'left' ? -width : width) },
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
  const slides = opens === 'slide';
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
          <Picture door={door} />
          <Visitor door={door} />
        </span>
        {!open ? null : leaves === 1 ? (
          <Leaf door={door} {...opening} hinge="left" slides={slides} />
        ) : (
          <>
            <Leaf
              door={door}
              x={x}
              y={y}
              width={half}
              height={height}
              hinge="left"
              slides={slides}
            />
            <Leaf
              door={door}
              x={x + half}
              y={y}
              width={half}
              height={height}
              hinge="right"
              slides={slides}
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
