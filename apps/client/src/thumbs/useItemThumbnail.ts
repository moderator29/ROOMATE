/**
 * The picture of one thing, asked for only once its tile is near the screen.
 *
 * Hand it the element the picture will sit in. Until that element comes
 * within `AHEAD` of the viewport nothing is rendered, so a long list draws
 * the handful in view first, one at a time (`render.ts` queues them).
 */

import { useEffect, useState, type RefObject } from 'react';
import { pictureSource, type ThumbKind } from './render.ts';

/** How far outside the screen a tile may be and still start its picture. */
const AHEAD = '120px';

export type ThumbState =
  | { readonly status: 'none' }
  | { readonly status: 'loading' }
  | { readonly status: 'ready'; readonly url: string };

export function useItemThumbnail(
  kind: ThumbKind,
  id: string,
  anchor: RefObject<Element | null>,
): ThumbState {
  const drawable = pictureSource().can(kind, id);
  const [url, setUrl] = useState<string | null | undefined>(() =>
    drawable ? pictureSource().cached(kind, id) : null,
  );

  useEffect(() => {
    if (!drawable || url !== undefined) return;
    const node = anchor.current;
    if (node === null) return;
    let live = true;
    const start = (): void => {
      void pictureSource()
        .render(kind, id)
        .then((made) => {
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
  }, [anchor, drawable, id, kind, url]);

  if (typeof url === 'string') return { status: 'ready', url };
  return drawable && url === undefined ? { status: 'loading' } : { status: 'none' };
}
