/**
 * The picture of one thing, asked for only once its tile is near the screen.
 *
 * Hand it the element the picture will sit in. Until that element comes
 * within `AHEAD` of the viewport nothing is fetched, so a long list asks for
 * the handful in view first.
 */

import { useEffect, useState, type RefObject } from 'react';
import { bakedPictureFor } from './shapes.ts';

/** How far outside the screen a tile may be and still start its picture. */
const AHEAD = '120px';

/** Pictures a tile has already asked for: the next tile of the same thing shows it at once. */
const asked = new Set<string>();

export type ThumbState =
  | { readonly status: 'none' }
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly url: string };

export function useItemThumbnail(id: string, anchor: RefObject<Element | null>): ThumbState {
  const picture = bakedPictureFor(id);
  const [near, setNear] = useState(false);
  const here = near || (picture !== undefined && asked.has(picture));

  useEffect(() => {
    if (picture === undefined || here) return;
    const node = anchor.current;
    if (node === null) return;
    const start = (): void => {
      asked.add(picture);
      setNear(true);
    };
    if (typeof IntersectionObserver === 'undefined') {
      start();
      return;
    }
    const watch = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        watch.disconnect();
        start();
      },
      { rootMargin: AHEAD },
    );
    watch.observe(node);
    return () => {
      watch.disconnect();
    };
  }, [anchor, here, picture]);

  if (picture === undefined) return { status: 'none' };
  return here ? { status: 'ready', url: picture } : { status: 'loading' };
}
