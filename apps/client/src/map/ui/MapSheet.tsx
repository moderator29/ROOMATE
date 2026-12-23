/**
 * The sheet under the map, in three rests: a peek that leaves the city in
 * view, half, and full. It follows the hold: along the bottom of a phone held
 * upright and a tablet stood up, down the side of anything wide.
 *
 * The whole head answers a drag, not only the handle; a flick goes to the
 * next rest that way and a slow pull settles at the nearest. The keyboard and
 * a screen reader have the same three through the handle.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { t } from '@roomate/content';
import { cx } from '../../ui/index.ts';
import { sheetPlace } from './sheetPlace.ts';
import styles from './CityMap.module.css';

export type SheetRest = 'peek' | 'half' | 'full';

const ORDER: readonly SheetRest[] = ['peek', 'half', 'full'];
/** Pixels a millisecond: quicker than this is a flick. */
const FLICK = 0.45;
const SLOP = 6;
/** The page that comes back where he left it. */
export const LIST_PAGE = 'list';
const MIDDLE_SHARE = 0.54;
/** Air under the last line of a sheet that fits its words. */
const BREATH_PX = 28;

export interface SheetSizes {
  readonly peek: number;
  readonly half: number;
  readonly full: number;
}

/** Half way is no taller than what it holds: `content` is everything under the head. */
export function sheetSizes(
  height: number,
  peek: number,
  topClear: number,
  content = Number.POSITIVE_INFINITY,
): SheetSizes {
  const full = Math.max(peek, height - topClear);
  return {
    peek: Math.min(peek, full),
    half: Math.min(full, Math.max(peek, Math.min(height * MIDDLE_SHARE, peek + content))),
    full,
  };
}

/** The rest a sheet let go at this height, at this speed (up is positive), goes to. */
export function restFor(
  height: number,
  speed: number,
  from: SheetRest,
  sizes: SheetSizes,
): SheetRest {
  if (Math.abs(speed) > FLICK) {
    const next = ORDER[ORDER.indexOf(from) + (speed > 0 ? 1 : -1)];
    return next ?? from;
  }
  return ORDER.reduce((best, rest) =>
    Math.abs(sizes[rest] - height) < Math.abs(sizes[best] - height) ? rest : best,
  );
}

export interface MapSheetProps {
  readonly rest: SheetRest;
  readonly onRest: (rest: SheetRest) => void;
  readonly side: boolean;
  /** What the sheet is showing: `list`, or one place, or the way there. Each opens at its top. */
  readonly page: string;
  readonly sizes: SheetSizes;
  /** Told the height of what must show at a peek, whenever it changes. */
  readonly onHead: (height: number) => void;
  /** Told the height of what lies under the head, foot included, whenever it changes. */
  readonly onContent: (height: number) => void;
  readonly head: ReactNode;
  readonly children: ReactNode;
  readonly foot?: ReactNode;
}

export function MapSheet({
  rest,
  onRest,
  side,
  page,
  sizes,
  onHead,
  onContent,
  head,
  children,
  foot,
}: MapSheetProps): React.JSX.Element {
  const sheet = useRef<HTMLElement | null>(null);
  const top = useRef<HTMLElement | null>(null);
  const [drag, setDrag] = useState<number | null>(null);
  const hand = useRef<{
    id: number;
    y: number;
    from: number;
    last: number;
    at: number;
    speed: number;
  } | null>(null);

  useEffect(() => {
    const element = top.current;
    if (element === null) return undefined;
    const observer = new ResizeObserver(() => {
      onHead(element.offsetHeight);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
    };
  }, [onHead]);

  const body = useRef<HTMLDivElement | null>(null);
  const [place] = useState(() => sheetPlace(LIST_PAGE));
  useLayoutEffect(() => {
    if (body.current !== null) body.current.scrollTop = place.opensAt(page);
  }, [page, place]);

  const inner = useRef<HTMLDivElement | null>(null);
  const under = useRef<HTMLElement | null>(null);
  const footed = foot !== undefined;
  useEffect(() => {
    const words = inner.current;
    if (words === null) return undefined;
    const observer = new ResizeObserver(() => {
      onContent(words.offsetHeight + (under.current?.offsetHeight ?? 0) + BREATH_PX);
    });
    observer.observe(words);
    if (under.current !== null) observer.observe(under.current);
    return () => {
      observer.disconnect();
    };
  }, [onContent, footed]);

  const release = useCallback(() => {
    const held = hand.current;
    hand.current = null;
    if (held === null) return;
    const height = drag;
    setDrag(null);
    if (height !== null) onRest(restFor(height, held.speed, rest, sizes));
  }, [drag, onRest, rest, sizes]);

  const step = (by: 1 | -1): void => {
    onRest(ORDER[Math.max(0, Math.min(ORDER.length - 1, ORDER.indexOf(rest) + by))] ?? rest);
  };
  const height = drag ?? sizes[rest];

  return (
    <aside
      ref={sheet}
      className={cx(styles.sheet, side && styles.sheetSide, drag !== null && styles.sheetHeld)}
      style={
        side
          ? undefined
          : {
              height: sizes.full,
              transform: `translate3d(0, ${(sizes.full - height).toFixed(1)}px, 0)`,
            }
      }
      aria-label={t('tab.map')}
      data-map-ui
      data-testid="map-sheet"
      data-rest={rest}
    >
      <header
        ref={top}
        className={styles.sheetHead}
        onPointerDown={(event) => {
          if (side || hand.current !== null) return;
          if (event.target instanceof Element && event.target.closest('button, input') !== null)
            return;
          hand.current = {
            id: event.pointerId,
            y: event.clientY,
            from: sizes[rest],
            last: event.clientY,
            at: event.timeStamp,
            speed: 0,
          };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const held = hand.current;
          if (held?.id !== event.pointerId) return;
          held.speed = (held.last - event.clientY) / Math.max(1, event.timeStamp - held.at);
          held.last = event.clientY;
          held.at = event.timeStamp;
          const up = held.y - event.clientY;
          if (drag === null && Math.abs(up) < SLOP) return;
          setDrag(Math.max(sizes.peek * 0.8, Math.min(sizes.full, held.from + up)));
        }}
        onPointerUp={release}
        onPointerCancel={release}
      >
        {side ? null : (
          <span
            className={styles.grab}
            role="slider"
            tabIndex={0}
            aria-label={t('nav.sheet.grab')}
            aria-orientation="vertical"
            aria-valuemin={0}
            aria-valuemax={2}
            aria-valuenow={ORDER.indexOf(rest)}
            aria-valuetext={rest === 'peek' ? t('nav.sheet.peek') : t('nav.sheet.more')}
            data-testid="map-sheet-handle"
            onKeyDown={(event) => {
              if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
              event.preventDefault();
              step(event.key === 'ArrowUp' ? 1 : -1);
            }}
          />
        )}
        {head}
      </header>
      <div
        ref={body}
        className={styles.sheetBody}
        onScroll={(event) => {
          place.scrolled(page, event.currentTarget.scrollTop);
        }}
        inert={!side && rest === 'peek' && drag === null}
        style={side ? undefined : { paddingBottom: sizes.full - sizes[rest] }}
      >
        <div ref={inner}>{children}</div>
      </div>
      {foot === undefined ? null : (
        <footer
          ref={under}
          className={styles.sheetFoot}
          style={side ? undefined : { bottom: sizes.full - height }}
        >
          {foot}
        </footer>
      )}
    </aside>
  );
}
