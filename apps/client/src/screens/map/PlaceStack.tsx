/**
 * A building, cut open: every floor at once, top floor at the top.
 *
 * `docs/refs/city/04-dollshouse-block-many-floors.png` is the reference the
 * city README calls the most important one it holds — a block of flats with
 * every floor visible — and ROOMATE is a block of flats that had never once
 * been drawn as one. Seen from above the three floors of Number 14 are one
 * rectangle, which is exactly what the map used to show.
 *
 * So the inside of a building is a section rather than a plan: one band per
 * floor, in real order, each carrying its name, its one line, how many
 * raccoons are on it and whether it is somewhere you can go. Real text at
 * the type scale, not writing shrunk into an SVG.
 */

import type { MapPlace } from '@roomate/content';
import { cx } from '../../ui/index.ts';
import { HeadCount } from './HeadCount.tsx';
import styles from './map.module.css';

export interface PlaceStackProps {
  readonly places: readonly MapPlace[];
  /** The floor the player is standing on, when it is one of these. */
  readonly hereId: string | null;
  /** The floor the chooser is open on. */
  readonly pickedId: string | null;
  /** Raccoons inside each place, counted from what the game can see. */
  readonly counts: ReadonlyMap<string, number>;
  readonly onPick: (place: MapPlace) => void;
}

export function PlaceStack({
  places,
  hereId,
  pickedId,
  counts,
  onPick,
}: PlaceStackProps): React.JSX.Element {
  // Top floor at the top: the world lists a building's floors from the
  // ground up, and a section is read the other way round.
  const bands = [...places].reverse();
  return (
    <ul className={styles.stack} data-testid="place-stack">
      {bands.map((place) => {
        const here = counts.get(place.id) ?? 0;
        return (
          <li key={place.id}>
            <button
              type="button"
              className={cx(
                styles.band,
                !place.reachable && styles.bandShut,
                hereId === place.id && styles.bandHere,
                pickedId === place.id && styles.bandPicked,
              )}
              onClick={() => {
                onPick(place);
              }}
              data-testid={`band-${place.id}`}
            >
              <span className={styles.bandName}>{place.name}</span>
              <span className={styles.bandLine}>{place.line}</span>
              <span className={styles.bandHeads}>
                <HeadCount count={here} testId={`count-${place.id}`} />
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
