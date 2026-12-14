/**
 * The picture of a vehicle in a forecourt listing.
 *
 * A render of the real model, made by `tests/e2e/vehicle-previews.spec.ts`
 * and served as a plain image: a listing has to show what is being sold, and
 * a dozen live canvases on one screen would be a dozen WebGL contexts on a
 * phone.
 *
 * If the file is ever missing the row still reads — it falls back to the
 * group glyph rather than leaving a hole where the vehicle should be.
 */

import { useState } from 'react';
import { Bike, Car, Truck } from '../../ui/icons/index.ts';
import type { VehicleKindId } from '@roomate/content';
import type { VehicleGroup } from '@roomate/sim';
import { previewSrc } from './previews.ts';
import styles from './yard.module.css';

export interface VehicleShotProps {
  readonly id: VehicleKindId;
  /** The vehicle's own name, so the picture is not silent to a screen reader. */
  readonly name: string;
  readonly group: VehicleGroup;
  /** Big enough to read the shape of, for the one being looked over. */
  readonly size?: 'row' | 'look';
}

function glyph(group: VehicleGroup): React.JSX.Element {
  if (group === 'bike') return <Bike size={20} strokeWidth={2.4} aria-hidden />;
  return group === 'van' ? (
    <Truck size={20} strokeWidth={2.4} aria-hidden />
  ) : (
    <Car size={20} strokeWidth={2.4} aria-hidden />
  );
}

export function VehicleShot({
  id,
  name,
  group,
  size = 'row',
}: VehicleShotProps): React.JSX.Element {
  const [missing, setMissing] = useState(false);
  const className = size === 'look' ? styles.shotLook : styles.shot;

  if (missing) {
    return (
      <span className={className} data-testid={`shot-${id}`}>
        {glyph(group)}
      </span>
    );
  }

  return (
    <span className={className} data-testid={`shot-${id}`}>
      <img
        className={styles.shotImage}
        src={previewSrc(id)}
        alt={name}
        width={232}
        height={148}
        loading="lazy"
        decoding="async"
        onError={() => {
          setMissing(true);
        }}
      />
    </span>
  );
}
