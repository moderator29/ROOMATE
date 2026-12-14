/**
 * Whose counter this is: the brand's own tile, its name and its line.
 *
 * The tile is the brand's flat interface mark from Lane 11's pipeline
 * (`flatMarkSvg(brand, 'interface')`), on its own ground, never inside a
 * control (docs/design/IDENTITY.md §8). The place's accent draws the rule
 * under it, so the shop reads as a shop on the street and the jar reads as
 * the jar.
 */

import { useMemo } from 'react';
import { flatMarkSvg, type Brand } from '@roomate/content';
import styles from './lifekit.module.css';

export interface PlaceMarkProps {
  readonly brand: Brand;
  readonly testId?: string;
}

export function PlaceMark({ brand, testId }: PlaceMarkProps): React.JSX.Element {
  const src = useMemo(
    () => `data:image/svg+xml;utf8,${encodeURIComponent(flatMarkSvg(brand, 'interface'))}`,
    [brand],
  );
  return (
    <div className={styles.place} data-testid={testId}>
      <img className={styles.placeTile} src={src} alt="" width={40} height={40} />
      <span className={styles.placeText}>
        <span className={styles.placeName}>{brand.name}</span>
        <span className={styles.placeLine}>{brand.tagline}</span>
      </span>
    </div>
  );
}
