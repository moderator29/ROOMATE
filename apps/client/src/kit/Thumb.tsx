import { useRef } from 'react';
import { cx } from '../ui/cx.ts';
import { useItemThumbnail } from '../thumbs/useItemThumbnail.ts';
import styles from './Thumb.module.css';

export interface ThumbProps {
  /** The item's id in the catalogue. */
  readonly itemId: string;
  /** s sits in a row (48 px); m heads a card and fills its width; l heads a sheet. */
  readonly size?: 's' | 'm' | 'l';
}

/**
 * The picture of a thing you can own: the real object, rendered. While it is
 * being made the shape of it breathes; if the thing has no object to draw,
 * nothing is drawn and the words carry the card. Never an icon in a tile.
 */
export function Thumb({ itemId, size = 'm' }: ThumbProps): React.JSX.Element | null {
  const well = useRef<HTMLSpanElement>(null);
  const thumb = useItemThumbnail('prop', itemId, well);
  if (thumb.status === 'none') return null;
  return (
    <span
      ref={well}
      className={cx(styles.thumb, styles[size], thumb.status === 'loading' && styles.waiting)}
      aria-hidden="true"
      data-art={thumb.status}
    >
      {thumb.status === 'ready' ? (
        <img className={styles.picture} src={thumb.url} alt="" draggable={false} />
      ) : null}
    </span>
  );
}
