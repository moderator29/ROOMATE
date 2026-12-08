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
  /**
   * Raccoons inside each place. Drawn as a figure on the place itself, so
   * the plan says where the world is busy without anything being opened.
   * A place nobody is in carries no mark at all.
   */
  readonly counts: ReadonlyMap<string, number>;
}

/**
 * How wide a letter is, as a share of the label's own size.
 *
 * The plan is drawn in the world's units, so a name is only written inside a
 * place when the name really fits inside it — a city on a country plan and a
 * block on a district plan are wildly different sizes, and a label that
 * spills across its neighbour is worse than no label at all. The list under
 * the plan carries every name in real text, so nothing is lost either way.
 */
const LETTER_SHARE = 0.54;

/**
 * The box a place is drawn in, in the plan's own units. A place with no
 * footprint is given a small square of its own so it can still be tapped.
 */
function boxOf(place: MapPlace, unit: number): Box | null {
  if (place.rect !== null) {
    return {
      x: place.rect.x[0],
      z: place.rect.z[0],
      width: place.rect.x[1] - place.rect.x[0],
      depth: place.rect.z[1] - place.rect.z[0],
    };
  }
  if (place.at === null) return null;
  const side = unit * 0.06;
  return { x: place.at.x - side / 2, z: place.at.z - side / 2, width: side, depth: side };
}

interface Box {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
}

/** Whether two boxes share any ground at all. */
function overlap(a: Box, b: Box): boolean {
  return (
    a.x < b.x + b.width && b.x < a.x + a.width && a.z < b.z + b.depth && b.z < a.z + a.depth
  );
}

export function MapPlan({
  view,
  hereId,
  pickedId,
  onPick,
  pins,
  counts,
}: MapPlanProps): React.JSX.Element {
  const unit = Math.max(view.width, view.depth);
  const boxes = view.places.map((place) => boxOf(place, unit));
  const stroke = unit / 400;
  const numberSize = unit * 0.042;
  const labelSize = unit * 0.028;
  return (
    <svg
      className={styles.plan}
      viewBox={`${view.origin.x} ${view.origin.z} ${view.width} ${view.depth}`}
      role="img"
      aria-label={view.parent?.name ?? t('map.plan.heading')}
      data-testid={`plan-${view.parent?.id ?? view.level}`}
    >
      {/*
        Two passes, rects then labels, because places can overlap on a plan
        and a name half under a neighbour is a name nobody can read. The
        labels take no pointer events, so the box underneath is still what a
        tap finds.
      */}
      {view.places.map((place) => {
        const box = boxOf(place, unit);
        if (box === null) return null;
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
              x={box.x}
              y={box.z}
              width={box.width}
              height={box.depth}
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
          </g>
        );
      })}
      {view.places.map((place, index) => {
        const box = boxOf(place, unit);
        if (box === null) return null;
        /*
         * Two places can stand on the same ground — a row of shops is
         * anchored along one stretch of street, and their blocks were drawn
         * wide enough to lie over each other. Centred writing on boxes like
         * that lands in the same spot twice, so a shared box keeps only its
         * number and takes it to the top left, where two boxes differ.
         */
        const shared = boxes.some(
          (other, otherIndex) => otherIndex !== index && other !== null && overlap(box, other),
        );
        const centreX = box.x + box.width / 2;
        const centreZ = box.z + box.depth / 2;
        // The name goes under the number, and only when both fit inside the
        // place with room to spare. Everything has its name in the list
        // below the plan, so a tight box simply carries its number.
        const named =
          !shared &&
          place.name.length * labelSize * LETTER_SHARE <= box.width * 0.94 &&
          box.depth >= numberSize + labelSize * 2;
        return (
          <g key={`${place.id}-label`} className={styles.planLabel}>
            <text
              x={shared ? box.x + numberSize * 0.6 : centreX}
              y={
                shared
                  ? box.z + numberSize
                  : named
                    ? centreZ - labelSize * 0.2
                    : centreZ + numberSize * 0.35
              }
              className={cx(styles.planNumber, shared && styles.planNumberCorner)}
              style={{ fontSize: `${numberSize}px` }}
            >
              {formatNumber(index + 1)}
            </text>
            {named ? (
              <text
                x={centreX}
                y={centreZ + labelSize * 1.1}
                className={styles.planName}
                style={{ fontSize: `${labelSize}px` }}
              >
                {place.name}
              </text>
            ) : null}
          </g>
        );
      })}
      {/*
        The head-count, drawn on the place rather than beside it: a figure in
        the top right of its own box, and nothing at all where nobody is.
      */}
      {view.places.map((place) => {
        const box = boxOf(place, unit);
        const here = counts.get(place.id) ?? 0;
        if (box === null || here <= 0) return null;
        const r = numberSize * 0.62;
        const cx0 = box.x + box.width - r * 1.3;
        const cz0 = box.z + r * 1.3;
        return (
          <g key={`${place.id}-heads`} className={styles.planLabel}>
            <circle cx={cx0} cy={cz0} r={r} strokeWidth={stroke} className={styles.headsDot} />
            <text
              x={cx0}
              y={cz0 + r * 0.38}
              className={styles.headsCount}
              style={{ fontSize: `${r * 1.1}px` }}
            >
              {formatNumber(here)}
            </text>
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
