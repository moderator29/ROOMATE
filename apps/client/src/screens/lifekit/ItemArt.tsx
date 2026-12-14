/**
 * The art on an item tile: the real object when the props can build it,
 * the line icon when they cannot.
 *
 * The picture is asked for only once the tile is on screen (or about to
 * be), so a shop of thirty things renders the six you can see first, one at
 * a time. While it renders the well shows a shimmer the size of the art; if
 * it fails, the icon stays, which is what the tile showed before.
 */

import { useEffect, useRef, useState } from 'react';
import type { ShopItemDef } from '@roomate/content';
import { cx } from '../../ui/index.ts';
import { ItemIcon } from '../parts/itemIcons.tsx';
import { cachedThumb, hasThumb, renderThumb } from './thumbs.ts';
import styles from './itemArt.module.css';

export interface ItemArtProps {
  readonly itemId: string;
  readonly icon: ShopItemDef['icon'];
  /** The bigger well, for a sheet or a confirm. */
  readonly large?: boolean;
}

/** How far outside the screen a tile may be and still start its picture. */
const AHEAD = '120px';

export function ItemArt({ itemId, icon, large = false }: ItemArtProps): React.JSX.Element {
  const drawable = hasThumb(itemId);
  const [url, setUrl] = useState<string | null | undefined>(() =>
    drawable ? cachedThumb(itemId) : null,
  );
  const well = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!drawable || url !== undefined) return;
    const node = well.current;
    if (node === null) return;
    let live = true;
    const start = (): void => {
      void renderThumb(itemId).then((made) => {
        if (live) setUrl(made);
      });
    };
    if (typeof IntersectionObserver === 'undefined') {
      start();
      return () => {
        live = false;
      };
    }
    const watch = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          watch.disconnect();
          start();
        }
      },
      { rootMargin: AHEAD },
    );
    watch.observe(node);
    return () => {
      live = false;
      watch.disconnect();
    };
  }, [drawable, itemId, url]);

  const loading = drawable && url === undefined;
  return (
    <span
      ref={well}
      className={cx(styles.well, large && styles.large, typeof url === 'string' && styles.shot)}
      aria-hidden="true"
      data-art={typeof url === 'string' ? 'render' : loading ? 'loading' : 'icon'}
    >
      {typeof url === 'string' ? (
        <img className={styles.img} src={url} alt="" draggable={false} />
      ) : loading ? (
        <span className={styles.shimmer} />
      ) : (
        <ItemIcon icon={icon} size={large ? 34 : 22} />
      )}
    </span>
  );
}
