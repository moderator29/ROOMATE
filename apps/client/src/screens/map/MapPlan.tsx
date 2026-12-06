/**
 * One view of the world, drawn from above.
 *
 * An SVG in the source's own units, so a flat is its real metres and a
 * country is its real kilometres and the component never has to know which
 * it was handed. It draws what it is given and nothing else: a place that is
 * not somewhere to go is dimmed, and no marker stands for nothing.
 */

import { formatNumber, t, type MapPlace } from '@roomate/content';
import { cx } from '../../ui/index.ts';
import type { PlanView } from '../../map/mapSource.ts';
import styles from './map.module.css';

export interface MapPlanProps {
  readonly view: PlanView;
  /** The place the player is standing in, when it is one of these. */
  readonly hereId: string | null;
  /** The place the chooser is open on, drawn as the one being aimed at. */
  readonly pickedId: string | null;
  readonly onPick: (place: MapPlace) => void;
  /** Anybody standing on this plan, in the plan's own units. */
  readonly pins: readonly { readonly id: string; readonly x: number; readonly z: number }[];
}

/** A label is drawn inside a place only when the place is wide enough. */
const LABEL_SHARE = 0.17;

function boundsOf(place: MapPlace): {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
} | null {
  if (place.rect !== null) {
    return {
      x: place.rect.x[0],
      z: place.rect.z[0],
      width: place.rect.x[1] - place.rect.x[0],
      depth: place.rect.z[1] - place.rect.z[0],
    };
  }
  if (place.at === null) return null;
  return { x: place.at.x, z: place.at.z, width: 0, depth: 0 };
}

export function MapPlan({
  view,
  hereId,
  pickedId,
  onPick,
  pins,
}: MapPlanProps): React.JSX.Element {
  const unit = Math.max(view.width, view.depth);
  const stroke = unit / 400;
  return (
    <svg
      className={styles.plan}
      viewBox={`${view.origin.x} ${view.origin.z} ${view.width} ${view.depth}`}
      role="img"
      aria-label={view.parent?.name ?? t('map.plan.heading')}
      data-testid={`plan-${view.parent?.id ?? view.level}`}
    >
      {view.places.map((place, index) => {
        const box = boundsOf(place);
        if (box === null) return null;
        const width = box.width === 0 ? unit * 0.06 : box.width;
        const depth = box.depth === 0 ? unit * 0.06 : box.depth;
        const x = box.width === 0 ? box.x - width / 2 : box.x;
        const z = box.depth === 0 ? box.z - depth / 2 : box.z;
        const centreX = x + width / 2;
        return (
          <g
            key={place.id}
            className={styles.planPlace}
            role="button"
            tabIndex={0}
            aria-label={place.name}
            onClick={() => {
              onPick(place);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onPick(place);
              }
            }}
          >
            <rect
              x={x}
              y={z}
              width={width}
              height={depth}
              rx={unit / 160}
              strokeWidth={stroke}
              className={cx(
                styles.planRect,
                styles[`kind-${place.kind}`],
                !place.reachable && styles.planDim,
                hereId === place.id && styles.planHere,
                pickedId === place.id && styles.planPicked,
              )}
            />
            <text
              x={centreX}
              y={z + depth / 2 + unit * 0.012}
              className={styles.planNumber}
              style={{ fontSize: `${unit * 0.042}px` }}
            >
              {formatNumber(index + 1)}
            </text>
            {width >= unit * LABEL_SHARE ? (
              <text
                x={centreX}
                y={z + depth / 2 + unit * 0.062}
                className={styles.planName}
                style={{ fontSize: `${unit * 0.028}px` }}
              >
                {place.name}
              </text>
            ) : null}
          </g>
        );
      })}
      {pins.map((pin) => (
        <circle
          key={pin.id}
          cx={pin.x}
          cy={pin.z}
          r={unit * 0.022}
          strokeWidth={stroke}
          className={styles.pin}
        />
      ))}
    </svg>
  );
}
