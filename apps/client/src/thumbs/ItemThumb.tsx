/**
 * The art on a tile for something you can own: the real object, rendered; the
 * sign of its kind for a food with no model yet; or the fallback the caller
 * hands in (a line icon) when there is no object to draw or the device will
 * not draw it. A shimmer fills the well while the
 * picture is being made.
 *
 * One component for every screen that shows owned or buyable things: the
 * shop, the bag, receipts, and the phone's "your things" (Lane 35).
 */

import { useRef, type ReactNode } from 'react';
import { FOOD_UNPICTURED } from '@roomate/content';
import { cx } from '../ui/index.ts';
import { FoodSign } from './FoodSign.tsx';
import type { ThumbKind } from './render.ts';
import { useItemThumbnail } from './useItemThumbnail.ts';
import styles from './itemThumb.module.css';

export interface ItemThumbProps {
  readonly kind: ThumbKind;
  readonly id: string;
  /** Drawn when there is no picture: the thing's line icon. */
  readonly fallback: ReactNode;
  /** The bigger well, for a sheet, a confirm or a receipt. */
  readonly large?: boolean;
}

export function ItemThumb({
  kind,
  id,
  fallback,
  large = false,
}: ItemThumbProps): React.JSX.Element {
  const well = useRef<HTMLSpanElement>(null);
  const thumb = useItemThumbnail(kind, id, well);
  const sign = FOOD_UNPICTURED[id];
  return (
    <span
      ref={well}
      className={cx(styles.well, large && styles.large, thumb.status === 'ready' && styles.shot)}
      aria-hidden="true"
      data-art={
        thumb.status === 'ready' ? 'render' : thumb.status === 'loading' ? 'loading' : 'icon'
      }
    >
      {thumb.status === 'ready' ? (
        <img className={styles.img} src={thumb.url} alt="" draggable={false} />
      ) : thumb.status === 'loading' ? (
        <span className={styles.shimmer} />
      ) : sign === undefined ? (
        fallback
      ) : (
        <FoodSign sign={sign} size={large ? 34 : 22} />
      )}
    </span>
  );
}
