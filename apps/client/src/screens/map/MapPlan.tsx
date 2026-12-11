/**
 * One view of the world, drawn from above.
 *
 * An SVG in the source's own units, so a flat is its real metres and a
 * country is its real kilometres and the component never has to know which
 * it was handed. It draws what it is given and nothing else: a place that is
 * not somewhere to go is dimmed, and no marker stands for nothing.
 *
 * Land on water, with a pin and a name on each place, after
 * `docs/refs/city/26-world-map-pick-a-home.jpg`. Boxes on an empty ground
 * with numbers in their corners is a diagram; the same boxes pinned and
 * named on water is a map, and a player can read one without being taught.
 */

import { formatNumber, t, type MapPlace } from '@roomate/content';
import { cx } from '../../ui/index.ts';
import { purposeOfId } from '../../map/placePurpose.ts';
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

export function MapPlan({
  view,
  hereId,
  pickedId,
  onPick,
  pins,
  counts,
}: MapPlanProps): React.JSX.Element {
  const unit = Math.max(view.width, view.depth);
  const stroke = unit / 400;
  const labelSize = unit * 0.03;
  return (
    <svg
      className={styles.plan}
      viewBox={`${view.origin.x} ${view.origin.z} ${view.width} ${view.depth}`}
      role="img"
      aria-label={view.parent?.name ?? t('map.plan.heading')}
      data-testid={`plan-${view.parent?.id ?? view.level}`}
    >
      {/*
        Two passes, land then pins, because places can overlap on a plan and
        a pin half under a neighbour's land is a pin nobody can read. The
        pins take no pointer events, so the land underneath is still what a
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
              rx={unit * 0.016}
              strokeWidth={stroke}
              className={cx(
                styles.planRect,
                styles[`kind-${place.kind}`],
                /* Tinted by what the place is for, so two shops on the same
                   kerb are not one colour. The kind's tint stays underneath
                   for anything with no purpose of its own. */
                styles[`purpose-${purposeOfId(place.id)}`],
                !place.reachable && styles.planDim,
                hereId === place.id && styles.planHere,
                pickedId === place.id && styles.planPicked,
              )}
            />
          </g>
        );
      })}
      {/*
        A pin per place, not a number written inside it.
        `docs/refs/city/26-world-map-pick-a-home.jpg` is a map because the
        places are pinned and named on the land; ours was a grid of boxes
        with numbers in their corners, which is a diagram. The pin carries
        the number the list below uses, the name sits under its point, and a
        busy place wears its head-count on the shoulder of the pin.
      */}
      {view.places.map((place, index) => {
        const box = boxOf(place, unit);
        if (box === null) return null;
        const centreX = box.x + box.width / 2;
        const centreZ = box.z + box.depth / 2;
        /*
         * The pin never leaves the land it marks. A pin that climbed out of
         * its own box would be clipped by the edge of the plan at the top
         * row, and — because the markers take no pointer events — a tap on
         * one that hung over a neighbour would open the neighbour. So it is
         * shrunk until the whole of it, shoulder badge included, stands
         * inside its own box.
         */
        const r = Math.min(unit * 0.032, box.depth / 3.6, box.width / 2.8);
        const top = centreZ - r * 1.75;
        const head = top + r;
        const tip = top + r * 3.5;
        const here = counts.get(place.id) ?? 0;
        /*
         * A name wider than the land it names is a name across its
         * neighbour, and a name below a pin that fills its box is a name on
         * the next place down. Every place is written out in full in the
         * list below the plan, so a tight one simply keeps its pin.
         */
        const named =
          place.name.length * labelSize * LETTER_SHARE <= box.width &&
          box.z + box.depth - tip >= labelSize * 1.7;
        return (
          <g key={`${place.id}-pin`} className={styles.planLabel}>
            <path
              d={
                `M ${String(centreX)} ${String(tip)} ` +
                `L ${String(centreX - r * 0.74)} ${String(head + r * 0.68)} ` +
                `A ${String(r)} ${String(r)} 0 1 1 ${String(centreX + r * 0.74)} ` +
                `${String(head + r * 0.68)} Z`
              }
              strokeWidth={stroke}
              className={cx(
                styles.planPin,
                hereId === place.id && styles.planPinHere,
                pickedId === place.id && styles.planPinPicked,
                !place.reachable && styles.planDim,
              )}
            />
            <text
              x={centreX}
              y={head + r * 0.42}
              className={styles.planNumber}
              style={{ fontSize: `${String(r * 1.15)}px` }}
            >
              {formatNumber(index + 1)}
            </text>
            {here > 0 ? (
              <g>
                <circle
                  cx={centreX + r * 0.95}
                  cy={head - r * 0.72}
                  r={r * 0.62}
                  strokeWidth={stroke}
                  className={styles.headsDot}
                />
                <text
                  x={centreX + r * 0.95}
                  y={head - r * 0.72 + r * 0.24}
                  className={styles.headsCount}
                  style={{ fontSize: `${String(r * 0.7)}px` }}
                >
                  {formatNumber(here)}
                </text>
              </g>
            ) : null}
            {named ? (
              <text
                x={centreX}
                y={tip + labelSize * 1.3}
                className={styles.planName}
                style={{ fontSize: `${String(labelSize)}px` }}
                strokeWidth={labelSize * 0.3}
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
