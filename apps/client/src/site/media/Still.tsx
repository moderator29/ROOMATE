/**
 * One of the site's pictures, at the width the screen needs: AVIF, then
 * WebP, over a placeholder that is already in the page. `tall` names a
 * second picture composed for an upright screen, not a crop of the first.
 *
 * The pictures are taken by `tools/stills/` in the running game;
 * `album.json` is its own record of what it made.
 */

import type { CSSProperties } from 'react';
import { cx } from '../../ui/cx.ts';
import album from './album.json';
import styles from './still.module.css';

interface Entry {
  readonly width: number;
  readonly height: number;
  readonly widths: readonly number[];
  readonly blur: string;
}

export type StillId = keyof typeof album;
const ALBUM: Readonly<Record<StillId, Entry>> = album;

export const TALL = '(max-aspect-ratio: 1/1)';

function set(id: StillId, type: 'avif' | 'webp'): string {
  return ALBUM[id].widths
    .map((w) => `/media/stills/${id}-${String(w)}.${type} ${String(w)}w`)
    .join(', ');
}

/** Whether the photographer has taken it yet. */
export function taken(id: StillId): boolean {
  return ALBUM[id].widths.length > 0;
}

/** One file of a picture, for a poster or a plain address. */
export function stillUrl(id: StillId, about = 1600, type: 'avif' | 'webp' = 'webp'): string {
  const { widths } = ALBUM[id];
  const width = widths.find((w) => w >= about) ?? widths[widths.length - 1] ?? 0;
  if (width === 0) return '';
  return `/media/stills/${id}-${String(width)}.${type}`;
}

export interface StillProps {
  readonly id: StillId;
  readonly tall?: StillId | undefined;
  /** Empty for a picture that only decorates. */
  readonly alt: string;
  /** How wide it is drawn, as the `sizes` attribute says it. */
  readonly sizes: string;
  readonly className?: string | undefined;
  /** The first picture of a page: asked for at once. */
  readonly first?: boolean | undefined;
  readonly style?: CSSProperties | undefined;
  /** Shown while the picture itself has not been taken. */
  readonly spare?: string | undefined;
}

export function Still({
  id,
  tall,
  alt,
  sizes,
  className,
  first = false,
  style,
  spare,
}: StillProps): React.JSX.Element {
  const { width, height, widths, blur } = ALBUM[id];
  /* Named but not taken yet: the frame stays, plain. */
  if (widths.length === 0)
    return (
      <span className={styles.frame}>
        {spare === undefined ? null : (
          <img src={spare} alt={alt} className={cx(styles.picture, className)} loading="lazy" />
        )}
      </span>
    );
  return (
    <picture className={styles.frame}>
      {tall === undefined ? null : (
        <>
          <source media={TALL} type="image/avif" srcSet={set(tall, 'avif')} sizes={sizes} />
          <source media={TALL} type="image/webp" srcSet={set(tall, 'webp')} sizes={sizes} />
        </>
      )}
      <source type="image/avif" srcSet={set(id, 'avif')} sizes={sizes} />
      <img
        src={stillUrl(id)}
        srcSet={set(id, 'webp')}
        sizes={sizes}
        width={width}
        height={height}
        alt={alt}
        className={cx(styles.picture, className)}
        style={{ ...(blur === '' ? {} : { backgroundImage: `url(${blur})` }), ...style }}
        loading={first ? 'eager' : 'lazy'}
        fetchPriority={first ? 'high' : 'auto'}
        decoding="async"
        draggable={false}
      />
    </picture>
  );
}
