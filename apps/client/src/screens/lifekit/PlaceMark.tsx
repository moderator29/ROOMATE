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
import { BRANDS, flatMarkSvg, type Brand } from '@roomate/content';
import styles from './lifekit.module.css';

export interface PlaceMarkProps {
  readonly brand: Brand;
  readonly testId?: string;
}

/** The brand's own tile alone: the lead picture on a card about that place. */
export function BrandTile({ brand }: { readonly brand: Brand }): React.JSX.Element {
  const src = useMemo(
    () => `data:image/svg+xml;utf8,${encodeURIComponent(flatMarkSvg(brand, 'interface'))}`,
    [brand],
  );
  return <img className={styles.placeTile} src={src} alt="" width={40} height={40} />;
}

/** A place, by the name the world gives it, to its brand record. */
export function brandNamed(placeName: string): Brand | undefined {
  const wanted = placeName.trim().toLowerCase();
  return BRANDS.find((brand) => brand.name.toLowerCase() === wanted);
}

export function PlaceMark({ brand, testId }: PlaceMarkProps): React.JSX.Element {
  return (
    <div className={styles.place} data-testid={testId}>
      <BrandTile brand={brand} />
      <span className={styles.placeText}>
        <span className={styles.placeName}>{brand.name}</span>
        <span className={styles.placeLine}>{brand.tagline}</span>
      </span>
    </div>
  );
}
